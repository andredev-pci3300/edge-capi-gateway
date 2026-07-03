import type { Env } from '../types';

export function corsHeaders(request: Request, env: Env): HeadersInit {
  const origin = request.headers.get('origin');
  const allowedOrigin = env.ALLOWED_ORIGIN || '*';
  const allowOrigin = allowedOrigin === '*' || origin === allowedOrigin ? (origin ?? allowedOrigin) : allowedOrigin;

  // CORS restrito por env para permitir frontend local sem abrir credenciais por padrão.
  return {
    'access-control-allow-origin': allowOrigin,
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
    'access-control-max-age': '86400',
    vary: 'Origin'
  };
}

export function withCors(response: Response, request: Request, env: Env): Response {
  const headers = new Headers(response.headers);
  Object.entries(corsHeaders(request, env)).forEach(([key, value]) => {
    headers.set(key, String(value));
  });
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}
