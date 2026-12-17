import { roles } from './auth-account-repository.mjs';
import { verifyPassword } from './password-crypto.mjs';
import { clearSessionCookie, readSessionCookie, sessionCookie } from './session-cookie-boundary.mjs';
import { createSessionAuthorization } from './session-authorization.mjs';

const fixtureLogin = /^fixture-user-(?:0[1-9]|[12][0-9]|30)@example\.invalid$/;
const headers = { 'Cache-Control': 'no-store, max-age=0', 'X-Content-Type-Options': 'nosniff' };
function json(status, body, cookie) {
  return Response.json(body, { status, headers: { ...headers, ...(cookie ? {'Set-Cookie': cookie} : {}) } });
}
const unavailable = () => json(503, {error: 'indisponivel'});
const unauthenticated = () => json(401, {error: 'credenciais_invalidas'});
const unauthorized = () => json(403, {error: 'acesso_negado'});

export function fixtureModeEnabled(env) {
  return env.NODE_ENV === 'development' && env.LOGISTICA_FIXTURES === '1' &&
    !env.RAILWAY_ENVIRONMENT && !env.RAILWAY_ENVIRONMENT_ID;
}
function localOrigin(request) {
  const url = new URL(request.url);
  return url.hostname === 'localhost' && ['http:', 'https:'].includes(url.protocol) &&
    request.headers.get('origin') === url.origin;
}
async function readLogin(request) {
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json' || !request.body) return null;
  const reader = request.body.getReader();
  let size = 0;
  const chunks = [];
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 4096) { await reader.cancel(); return null; }
      chunks.push(Buffer.from(value));
    }
    const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!data || typeof data !== 'object' || Array.isArray(data) ||
        Object.keys(data).some(key => !['login', 'password'].includes(key)) ||
        typeof data.login !== 'string' || !fixtureLogin.test(data.login) ||
        typeof data.password !== 'string' || !data.password || Buffer.byteLength(data.password) > 1024) return null;
    return data;
  } catch { return null; }
  finally { reader.releaseLock(); }
}

// Only called by the isolated local fixture route; no public registration or production auth.
export function createFixtureSessionHandlers(accounts, sessions, { ttlMs }) {
  const authorize = createSessionAuthorization(sessions, async (id, permission, resource) =>
    permission === 'select-area' && roles.includes(resource) && (await accounts.listRoles(id)).includes(resource));
  return {
    async POST(request) {
      if (!localOrigin(request)) return unauthorized();
      const data = await readLogin(request);
      if (!data) return json(400, {error: 'entrada_invalida'});
      try {
        const account = await accounts.findByLogin(data.login);
        if (!account || !await verifyPassword(data.password, account.passwordHash)) return unauthenticated();
        const allowed = await accounts.listRoles(account.id);
        if (!allowed.length) return unauthorized();
        const oldToken = readSessionCookie(request.headers.get('cookie'));
        if (oldToken) await sessions.revoke(oldToken);
        const { token } = await sessions.issue(account.id);
        return json(200, { simulacao: true, areas: allowed }, sessionCookie(token, Math.floor(ttlMs / 1000)));
      } catch { return unavailable(); }
    },
    async GET(request) {
      try {
        const token = readSessionCookie(request.headers.get('cookie'));
        const session = await sessions.resolve(token);
        if (!session) return unauthenticated();
        const params = new URL(request.url).searchParams;
        const requestedRoles = params.getAll('area');
        if (requestedRoles.length > 1 || (requestedRoles.length && !roles.includes(requestedRoles[0])))
          return json(400, {error: 'area_invalida'});
        if (requestedRoles.length) {
          if (!await authorize(token, 'select-area', requestedRoles[0])) return unauthorized();
          return json(200, { simulacao: true, area: requestedRoles[0] });
        }
        const allowed = await accounts.listRoles(session.userId);
        if (!allowed.length) return unauthorized();
        return json(200, { simulacao: true, areas: allowed });
      } catch { return unavailable(); }
    },
    async DELETE(request) {
      if (!localOrigin(request)) return unauthorized();
      try {
        const token = readSessionCookie(request.headers.get('cookie'));
        if (token) await sessions.revoke(token);
        return json(200, { simulacao: true }, clearSessionCookie());
      } catch { return unavailable(); }
    }
  };
}
export function fixtureDisabledResponse() {
  return json(404, {error: 'indisponivel'});
}
