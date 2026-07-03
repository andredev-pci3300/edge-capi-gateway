import type { Env, MetaCapiRequest } from '../types';

export async function sendToMeta(env: Env, payload: MetaCapiRequest): Promise<Response> {
  const apiVersion = env.META_API_VERSION || 'v20.0';
  const endpoint = `https://graph.facebook.com/${apiVersion}/${env.PIXEL_ID}/events?access_token=${env.META_ACCESS_TOKEN}`;

  return fetch(endpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
}
