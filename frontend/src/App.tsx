import { useMemo, useState } from 'react';

type TrackingState =
  | { status: 'idle' }
  | { status: 'loading'; eventId: string }
  | { status: 'success'; eventId: string; response: unknown }
  | { status: 'error'; eventId?: string; message: string };

const workerUrl = import.meta.env.VITE_WORKER_URL || 'http://127.0.0.1:8787';

function createEventId(): string {
  return `purchase_${crypto.randomUUID()}`;
}

export function App() {
  const [state, setState] = useState<TrackingState>({ status: 'idle' });

  const samplePayload = useMemo(
    () => ({
      event_name: 'Purchase',
      value: 197,
      currency: 'BRL',
      event_source_url: window.location.href
    }),
    []
  );

  async function firePurchaseEvent() {
    const eventId = createEventId();
    setState({ status: 'loading', eventId });

    try {
      const response = await fetch(`${workerUrl}/track`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json'
        },
        body: JSON.stringify({
          ...samplePayload,
          event_id: eventId
        })
      });

      const body = (await response.json()) as unknown;

      if (!response.ok) {
        throw new Error(`Gateway retornou HTTP ${response.status}`);
      }

      setState({ status: 'success', eventId, response: body });
    } catch (error) {
      setState({
        status: 'error',
        eventId,
        message: error instanceof Error ? error.message : 'Falha ao enviar evento'
      });
    }
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-50">
      <section className="mx-auto flex min-h-screen w-full max-w-5xl flex-col justify-center px-6 py-12">
        <div className="max-w-3xl">
          <p className="mb-4 text-sm font-medium uppercase tracking-[0.18em] text-emerald-300">
            Server-side tracking gateway
          </p>
          <h1 className="text-4xl font-semibold leading-tight text-white md:text-6xl">
            Teste de envio CAPI sem pixel ou SDK no navegador.
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-8 text-zinc-300 md:text-lg">
            Esta landing page dispara apenas um POST assíncrono para o Cloudflare Worker. O IP e o User-Agent
            são capturados no edge e anexados ao payload enviado para a Meta Conversions API.
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-[1fr_0.8fr]">
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-medium text-white">Evento simulado</h2>
                <p className="mt-1 text-sm text-zinc-400">Purchase, BRL 197, event_id único.</p>
              </div>
              <button
                className="h-11 rounded-md bg-emerald-400 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
                onClick={firePurchaseEvent}
                disabled={state.status === 'loading'}
              >
                {state.status === 'loading' ? 'Enviando...' : 'Disparar evento'}
              </button>
            </div>
            <pre className="mt-5 overflow-x-auto rounded-md bg-zinc-950 p-4 text-xs leading-6 text-zinc-300">
              {JSON.stringify({ ...samplePayload, event_id: 'purchase_<uuid>' }, null, 2)}
            </pre>
          </div>

          <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-5">
            <h2 className="text-lg font-medium text-white">Status</h2>
            <div className="mt-4 min-h-40 rounded-md bg-zinc-950 p-4 text-sm leading-7 text-zinc-300">
              {state.status === 'idle' && <p>Aguardando disparo.</p>}
              {state.status === 'loading' && <p>Enviando {state.eventId} para o gateway...</p>}
              {state.status === 'success' && (
                <>
                  <p className="font-medium text-emerald-300">Evento aceito pelo gateway.</p>
                  <p className="break-all text-zinc-400">event_id: {state.eventId}</p>
                  <pre className="mt-3 overflow-x-auto text-xs">{JSON.stringify(state.response, null, 2)}</pre>
                </>
              )}
              {state.status === 'error' && (
                <>
                  <p className="font-medium text-red-300">Falha no envio.</p>
                  {state.eventId && <p className="break-all text-zinc-400">event_id: {state.eventId}</p>}
                  <p className="text-zinc-400">{state.message}</p>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
