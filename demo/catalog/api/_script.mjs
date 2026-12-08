// Shared helper for the Vercel functions (files starting with "_" are not deployed as endpoints).
// APPS_SCRIPT_URL = the Web App /exec URL of poc/public-api.gs, set in Vercel -> Settings -> Environment Variables.
// Later the data can move to Postgres: change only this file, the site keeps calling /api/parts and /api/img.

export async function callScript(params, timeoutMs = 25000) {
  const base = process.env.APPS_SCRIPT_URL;
  if (!base) throw httpError(503, 'APPS_SCRIPT_URL is not set in Vercel');
  const url = new URL(base);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(timeoutMs) });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch (e) {
    throw httpError(502, 'Apps Script did not answer with JSON. Is the Web App deployed with access "Anyone"?');
  }
  if (!res.ok || data.error) throw httpError(data.error === 'Photo not found' ? 404 : 502, data.error || 'Apps Script HTTP ' + res.status);
  return data;
}

export function httpError(status, message) { return Object.assign(new Error(message), { status }); }

export function fail(e) {
  return Response.json({ error: e.message }, { status: e.status || 500, headers: { 'Cache-Control': 'no-store' } });
}
