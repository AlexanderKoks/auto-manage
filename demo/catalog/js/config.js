/* Site settings.
 * Data: live API first (Vercel /api/parts -> Apps Script -> Google Sheet), the snapshot file if the API fails
 * or is not there (claude.ai demo page, local preview without Vercel).
 */
window.MILA_CONFIG = {
  api: 'api/parts',                    // '' = snapshot only
  snapshot: 'data/sheet-snapshot.json',
  includeSamples: true,                // add the "Sample listing" demo parts. Set to false before the site goes public.
  timeoutMs: 12000
};
