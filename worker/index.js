/**
 * Cloudflare Worker for Anime-tales
 * - Serves R2 bucket objects under /r2/<key> with ETag & long-lived caching
 * - Exposes a lightweight /api/health endpoint
 * - Falls back to Vite SPA static assets via env.ASSETS
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Health check endpoint
    if (url.pathname === '/api/health') {
      return Response.json({
        ok: true,
        service: 'anime-tales',
        r2Bound: Boolean(env.MEDIA_BUCKET),
      });
    }

    // Read objects from Cloudflare R2 bucket: /r2/<object-key>
    if (url.pathname.startsWith('/r2/')) {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response('Method Not Allowed', { status: 405 });
      }

      const key = decodeURIComponent(url.pathname.slice('/r2/'.length));
      if (!key || key.includes('..')) {
        return new Response('Invalid object key', { status: 400 });
      }

      const object =
        request.method === 'HEAD'
          ? await env.MEDIA_BUCKET.head(key)
          : await env.MEDIA_BUCKET.get(key);

      if (!object) {
        return new Response('Not Found', { status: 404 });
      }

      const headers = new Headers();
      if (object.httpMetadata?.contentType) {
        headers.set('content-type', object.httpMetadata.contentType);
      }
      if (object.httpEtag) {
        headers.set('etag', object.httpEtag);
      }
      headers.set('cache-control', 'public, max-age=31536000, immutable');
      headers.set('access-control-allow-origin', '*');

      if (request.method === 'HEAD') {
        return new Response(null, { status: 200, headers });
      }

      return new Response(object.body, { status: 200, headers });
    }

    // Serve Vite SPA static assets (with automatic single-page-application fallback)
    return env.ASSETS.fetch(request);
  },
};
