import { useEffect, useState } from 'react'
import {
  IconCheck,
  IconChef,
  IconClock,
  IconPrinter,
  IconRefresh,
} from './Icons'
import useFetch from '../hooks/useFetch'
import useRestaurant from '../hooks/useRestaurant'
import {
  formatearFechaCortaPeru,
  formatearHoraPeru,
} from '../utils/peruDateTime'
import { imprimirComanda } from '../utils/printComanda'

function minutosTranscurridos(fechaIso) {
  const diffMs = Date.now() - new Date(fechaIso).getTime()
  return Math.max(0, Math.floor(diffMs / 60000))
}

function ItemKds({ det }) {
  return (
    <div className="py-3">
      <div className="flex items-baseline gap-2">
        <span className="inline-flex min-w-5.5 items-center justify-center rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-zinc-900 tabular-nums">
          {det.cantidad}x
        </span>
        <span className="text-[13px] font-semibold text-zinc-950">
          {det.producto?.nombre}
        </span>
      </div>

      {det.nota_cocina && (
        <div className="mt-1.5 ml-7 rounded-lg border border-zinc-200/80 bg-zinc-100/70 px-2.5 py-1 text-xs font-medium text-zinc-800">
          ↳ {det.nota_cocina}
        </div>
      )}
    </div>
  )
}

export default function CocinaBarView() {
  const { refetchBootstrap, mostrarMensaje } = useRestaurant()
  const [autoRefresh, setAutoRefresh] = useState(true)

  const {
    data: colaData,
    loading,
    refetch: cargarCola,
  } = useFetch('/cocina/cola?area=cocina')

  const { loading: mutating, execute: executeComanda } = useFetch(
    null,
    'PATCH',
    null,
    false
  )

  const cola = colaData || []

  useEffect(() => {
    function onGlobalRefresh() {
      cargarCola()
    }
    window.addEventListener('app:refresh', onGlobalRefresh)
    return () => window.removeEventListener('app:refresh', onGlobalRefresh)
  }, [cargarCola])

  useEffect(() => {
    if (!autoRefresh) return undefined
    const timer = setInterval(cargarCola, 8000)
    return () => clearInterval(timer)
  }, [autoRefresh, cargarCola])

  async function marcarEntregado(comanda) {
    try {
      await executeComanda({
        url: `/comandas/${comanda.id}/estado`,
        method: 'PATCH',
        body: { estado: 'entregada' },
      })
      cargarCola()
      refetchBootstrap()
      mostrarMensaje('success', `${comanda.codigo} marcada como entregada.`)
    } catch (err) {
      mostrarMensaje('error', err.message)
    }
  }

  return (
    <div className="space-y-5">
      {/* Barra superior limpia sin resumen */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-medium text-zinc-500 tabular-nums">
          {cola.length}{' '}
          {cola.length === 1 ? 'comanda en cocina' : 'comandas en cocina'}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRefresh((v) => !v)}
            className="inline-flex h-8.5 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-600 shadow-2xs transition-colors hover:border-zinc-300"
          >
            <span
              className={`size-2 rounded-full ${
                autoRefresh ? 'animate-pulse bg-emerald-500' : 'bg-zinc-300'
              }`}
            />
            <span>Auto 8s</span>
          </button>

          <button
            type="button"
            onClick={cargarCola}
            className="inline-flex h-8.5 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 shadow-2xs transition-colors hover:border-zinc-300 hover:bg-zinc-50"
          >
            <IconRefresh className="size-3.5 text-zinc-500" />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      {/* Tickets de Cocina */}
      {loading && cola.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-12 text-center">
          <div className="mx-auto mb-3 size-4 animate-spin rounded-full border-2 border-zinc-200 border-t-zinc-900" />
          <p className="text-xs font-medium text-zinc-500">
            Cargando comandas en cocina...
          </p>
        </div>
      ) : cola.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-14 text-center">
          <IconChef className="mx-auto mb-2.5 size-6 text-zinc-300" />
          <p className="text-sm font-medium text-zinc-700">
            No hay comandas en cocina
          </p>
          <p className="mt-0.5 text-xs text-zinc-400">
            Los nuevos pedidos aparecerán automáticamente aquí
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {cola.map((cmd) => {
            const mins = minutosTranscurridos(cmd.created_at)
            const demorado = mins >= 15

            const iniciales = cmd.detalles.filter(
              (d) => !d.es_adicional && (d.ronda || 1) === 1
            )
            const adicionales = cmd.detalles.filter(
              (d) => Boolean(d.es_adicional) || (d.ronda || 1) > 1
            )

            return (
              <div
                key={cmd.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)]"
              >
                <div>
                  <div className="flex items-center justify-between border-b border-zinc-200/80 bg-zinc-50/80 px-4 py-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-zinc-950 capitalize">
                          {cmd.tipo === 'salon'
                            ? cmd.mesa?.numero || 'Salón'
                            : cmd.tipo}
                        </span>
                        <span className="font-mono text-xs text-zinc-400">
                          {cmd.codigo}
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-500 tabular-nums">
                        {cmd.mozo?.name} ·{' '}
                        {formatearFechaCortaPeru(cmd.fecha, cmd.created_at)}{' '}
                        {formatearHoraPeru(cmd.hora, cmd.created_at)}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => imprimirComanda(cmd, 'cocina')}
                        title="Imprimir comanda"
                        className="inline-flex size-7 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-zinc-900 hover:text-zinc-950"
                      >
                        <IconPrinter className="size-3.5" />
                      </button>

                      <span
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-mono text-xs font-medium tabular-nums ${
                          demorado
                            ? 'bg-zinc-900 text-white'
                            : 'border border-zinc-200 bg-white text-zinc-600'
                        }`}
                      >
                        <IconClock className="size-3" />
                        {mins}m
                      </span>
                    </div>
                  </div>

                  {cmd.observaciones && (
                    <div className="border-b border-zinc-100 bg-zinc-50/40 px-4 py-2 text-xs text-zinc-600">
                      Obs:{' '}
                      <span className="font-medium text-zinc-800">
                        {cmd.observaciones}
                      </span>
                    </div>
                  )}

                  <div className="px-4">
                    {iniciales.length > 0 && (
                      <div className="divide-y divide-zinc-100">
                        {iniciales.map((det) => (
                          <ItemKds key={det.id} det={det} />
                        ))}
                      </div>
                    )}

                    {adicionales.length > 0 && (
                      <div>
                        <div className="my-2 flex items-center gap-2">
                          <div className="h-px flex-1 border-t border-dashed border-zinc-300" />
                          <span className="rounded-full border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-zinc-700 uppercase">
                            Agregados después ({adicionales.length})
                          </span>
                          <div className="h-px flex-1 border-t border-dashed border-zinc-300" />
                        </div>

                        <div className="divide-y divide-zinc-100">
                          {adicionales.map((det) => (
                            <ItemKds key={det.id} det={det} />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Único botón: Marcar entregado */}
                <div className="border-t border-zinc-100 bg-zinc-50/60 p-3">
                  <button
                    type="button"
                    disabled={mutating}
                    onClick={() => marcarEntregado(cmd)}
                    className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-3 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-zinc-800 disabled:opacity-50"
                  >
                    <IconCheck className="size-3.5" />
                    <span>Marcar entregado</span>
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
