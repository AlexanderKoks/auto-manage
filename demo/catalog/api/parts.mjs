// GET /api/parts -> public parts JSON (sheet column names), cached on Vercel's CDN.
// New or changed parts in AppSheet show up on the site within about 2 minutes.
import { callScript, httpError, fail } from './_script.mjs';

const PHOTO_COLS = ['Photo1', 'Photo2', 'Photo3', 'Photo4', 'Photo5', 'Photo6', 'Photo7', 'Photo8', 'Photo9', 'Photo10', 'DiagramURL'];

export async function GET() {
  try {
    const data = await callScript({ view: 'public' });
    if (!Array.isArray(data.parts)) throw httpError(502, 'Unexpected answer from Apps Script');
    // "gdrive:<id>" -> our own photo endpoint, so visitors never load images from Drive
    for (const p of data.parts) for (const c of PHOTO_COLS) {
      const v = p[c];
      if (typeof v === 'string' && v.startsWith('gdrive:')) p[c] = '/api/img?id=' + encodeURIComponent(v.slice(7));
    }
    return Response.json(data, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } });
  } catch (e) { return fail(e); }
}
