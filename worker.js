export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Reverse-proxy Supabase requests over HTTPS to avoid browser Mixed Content blocking
    if (url.pathname === '/supabase-proxy' || url.pathname.startsWith('/supabase-proxy/')) {
      if (request.method === 'OPTIONS') {
        return new Response(null, {
          status: 204,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': request.headers.get('Access-Control-Request-Headers') || '*',
            'Access-Control-Max-Age': '86400'
          }
        });
      }

      const upstreamOrigin = (
        env.SUPABASE_ORIGIN ||
        env.VITE_SUPABASE_URL ||
        'http://supabase-event.146.235.22.182.sslip.io'
      ).replace(/\/+$/, '');

      const targetPath = url.pathname.replace(/^\/supabase-proxy/, '') || '/';
      const targetUrl = `${upstreamOrigin}${targetPath}${url.search}`;

      const forwardHeaders = new Headers(request.headers);
      const upstreamHost = new URL(upstreamOrigin).host;
      forwardHeaders.set('Host', upstreamHost);
      forwardHeaders.delete('Origin');
      forwardHeaders.delete('Referer');

      const init = {
        method: request.method,
        headers: forwardHeaders,
        redirect: 'follow'
      };

      if (request.method !== 'GET' && request.method !== 'HEAD') {
        init.body = request.body;
      }

      const upstreamRes = await fetch(targetUrl, init);
      const resHeaders = new Headers(upstreamRes.headers);
      resHeaders.set('Access-Control-Allow-Origin', '*');
      resHeaders.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      resHeaders.set('Access-Control-Allow-Headers', '*');

      return new Response(upstreamRes.body, {
        status: upstreamRes.status,
        statusText: upstreamRes.statusText,
        headers: resHeaders
      });
    }

    // Serve compiled frontend assets (SPA)
    return env.ASSETS.fetch(request);
  }
};
