import { readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

// Discover only committed static simulation routes. A new dynamic route requires
// an explicit safe probe design; fail instead of overlooking it.
export function fixtureProbePaths(appRoot = fileURLToPath(new URL('../src/app/', import.meta.url))) {
  function collect(folder, prefix, filename) {
    const routes = [];
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!/^[a-z][a-z0-9-]*$/.test(entry.name)) {
          throw new Error('Unsupported simulation route segment: ' + entry.name);
        }
        routes.push(...collect(resolve(folder, entry.name), prefix + '/' + entry.name, filename));
      } else if (entry.isFile() && entry.name === filename) {
        routes.push(prefix);
      }
    }
    return routes;
  }
  const api = collect(resolve(appRoot, 'api/fixture'), '/api/fixture', 'route.ts');
  const pages = collect(resolve(appRoot, 'simulacao'), '/simulacao', 'page.tsx');
  // Professionals validates the area query. Checking only the bare route could
  // return 404 even if its development guard were removed.
  const expanded = pages.flatMap(path => path === '/simulacao/profissionais'
    ? [path, ...['empresa','motorista','ajudante'].map(area => path + '?area=' + area)]
    : [path]);
  if (api.length === 0 || pages.length === 0) throw new Error('Missing simulation route inventory');
  return Object.freeze([...api, ...expanded].sort());
}

// GET only. No login, credentials, cookies, request bodies or redirects.
// All failures are collected without exposing response bodies or error internals.
export async function checkFixtureIsolation(baseUrl, fetcher = fetch, { allowLoopback = false } = {}) {
  const origin = new URL(baseUrl);
  const local = allowLoopback && origin.protocol === 'http:' && origin.hostname === '127.0.0.1';
  if ((!local && origin.protocol !== 'https:') || origin.username || origin.password ||
      origin.pathname !== '/' || origin.search || origin.hash) {
    throw new Error('Expected a bare HTTPS origin without credentials (HTTP loopback only in local test)');
  }
  const paths = fixtureProbePaths();
  const results = await Promise.all(paths.map(async path => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetcher(new URL(path, origin), {
        method: 'GET', signal: controller.signal, redirect: 'error', cache: 'no-store',
        credentials: 'omit', headers: { accept: path.startsWith('/api/') ? 'application/json' : 'text/html' },
      });
      try {
        return response.status === 404 ? null : path + ' (HTTP ' + response.status + ')';
      } finally {
        await response.body?.cancel?.();
      }
    } catch {
      return path + ' (request or stream failed)';
    } finally {
      clearTimeout(timer);
    }
  }));
  const failed = results.filter(Boolean);
  if (failed.length) throw new Error('Fixture isolation failed: ' + failed.join('; '));
  return { checked: paths.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.env.SMOKE_BASE_URL) {
    console.error('SMOKE_BASE_URL is required');
    process.exitCode = 2;
  } else {
    try {
      const { checked } = await checkFixtureIsolation(process.env.SMOKE_BASE_URL);
      console.log('Public fixture isolation passed (' + checked + ' probes)');
    } catch (error) {
      console.error('Fixture isolation failed:', error instanceof Error ? error.message : 'unknown error');
      process.exitCode = 1;
    }
  }
}
