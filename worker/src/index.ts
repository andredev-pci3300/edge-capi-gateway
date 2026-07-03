import { Hono } from 'hono';
import { buildMetaPayload } from './meta/payload';
import { sendToMeta } from './meta/client';
import { corsHeaders, withCors } from './http/cors';
import { jsonResponse } from './http/json';
import type { ClientEventPayload, Env, TrackResponse } from './types';

const app = new Hono<{ Bindings: Env }>();

app.options('/track', (c) => new Response(null, { status: 204, headers: corsHeaders(c.req.raw, c.env) }));

app.post('/track', async (c) => {
  try {
    if (!c.env.META_ACCESS_TOKEN || !c.env.PIXEL_ID) {
      return withCors(
        jsonResponse({ ok: false, status: 500, error: 'Meta credentials are not configured' } satisfies TrackResponse, {
          status: 500
        }),
        c.req.raw,
        c.env
      );
    }

    const clientPayload = (await c.req.json()) as ClientEventPayload;
    const metaPayload = await buildMetaPayload(clientPayload, c.req.raw);
    const metaResponse = await sendToMeta(c.env, metaPayload);
    const metaBody: unknown = await metaResponse.json().catch(() => null);

    return withCors(
      jsonResponse(
        {
          ok: metaResponse.ok,
          status: metaResponse.status,
          event_id: metaPayload.data[0]?.event_id ?? clientPayload.event_id,
          meta: metaBody
        } satisfies TrackResponse,
        { status: metaResponse.ok ? 200 : metaResponse.status }
      ),
      c.req.raw,
      c.env
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid tracking payload';
    return withCors(
      jsonResponse({ ok: false, status: 400, error: message } satisfies TrackResponse, { status: 400 }),
      c.req.raw,
      c.env
    );
  }
});

app.get('/', (c) =>
  jsonResponse({
    service: 'edge-capi-gateway',
    status: 'ok',
    endpoints: ['/track']
  })
);

export default app;
