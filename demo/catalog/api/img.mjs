// GET /api/img?id=<Drive file id> -> photo bytes. Apps Script only hands out photos of public parts.
// A Drive file id never changes its content, so the CDN keeps each photo for a long time.
import { callScript, httpError, fail } from './_script.mjs';

const TYPES = /^image\/(jpeg|png|webp|gif|avif)$/;

export async function GET(request) {
  try {
    const id = new URL(request.url).searchParams.get('id') || '';
    if (!/^[A-Za-z0-9_-]{10,200}$/.test(id)) throw httpError(400, 'Bad photo id');
    const data = await callScript({ img: id });
    if (!TYPES.test(data.mime || '') || typeof data.b64 !== 'string') throw httpError(415, 'Not a web image');
    return new Response(Buffer.from(data.b64, 'base64'), {
      headers: {
        'Content-Type': data.mime,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=86400, s-maxage=2592000, immutable'
      }
    });
  } catch (e) { return fail(e); }
}
