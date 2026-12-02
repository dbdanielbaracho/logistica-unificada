import { digestSessionToken } from './session-token.mjs';

// Technical boundary only: no route or commercial authentication activation.
export function readSessionCookie(header) {
  if (typeof header !== 'string' || header.length > 8192 || /[\r\n\x00]/.test(header)) return null;
  const matches = header.split(';').map(x => x.trim()).filter(x => x.split('=', 1)[0].trim() === '__Host-session');
  if (matches.length !== 1 || !matches[0].startsWith('__Host-session=')) return null;
  const token = matches[0].slice('__Host-session='.length);
  return digestSessionToken(token) ? token : null;
}

export function sessionCookie(token, maxAgeSeconds) {
  if (!digestSessionToken(token) || !Number.isSafeInteger(maxAgeSeconds) || maxAgeSeconds <= 0) throw new TypeError('Invalid session cookie');
  return '__Host-session=' + token + '; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=' + maxAgeSeconds;
}

export function clearSessionCookie() {
  return '__Host-session=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0';
}
