import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  IconCalendar,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconReceipt,
  IconSearch,
} from './Icons'
import useFetch from '../hooks/useFetch'
import {
  desplazarFecha,
  formatearDiaLargoPeru,
  formatearFechaCortaPeru,
  formatearHoraPeru,
  getHoyPeru,
} from '../utils/peruDateTime'

const ComandaDetallePanel = lazy(() => import('./ComandaDetallePanel'))

const PER_PAGE = 15

const ESTADO_LABELS = {
  en_preparacion: 'En cocina',
  entregada: 'Entregado',
  pagada: 'Pagado',
  anulada: 'Anulado',
}

const DOT_ESTADO = {
  en_preparacion: 'bg-amber-500',
  entregada: 'bg-zinc-800',
  pagada: 'bg-emerald-500',
  anulada: 'bg-rose-500',
}

const COMPROBANTE_BADGE = {
  precuenta: 'Pre-cuenta',
  boleta: 'Boleta',
  factura: 'Factura',
}

function buildComandasUrl({
  page,
  fechaFiltro,
  filtroEstado,
  filtroTipo,
  filtroComprobante,
  busqueda,
}) {
  const qs = new URLSearchParams({
    paginado: '1',
    per_page: String(PER_PAGE),
    page: String(page),
  })

  if (fechaFiltro) {
    qs.set('fecha', fechaFiltro)
  }

  if (filtroEstado === 'activas') {
    qs.set('solo_activas', '1')
  } else if (filtroEstado !== 'todas') {
    qs.set('estado', filtroEstado)
  }

  if (filtroTipo !== 'todos') {
    qs.set('tipo', filtroTipo)
  }

  if (filtroComprobante !== 'todos') {
    qs.set('tipo_comprobante', filtroComprobante)
  }

  if (busqueda.trim()) {
    qs.set('q', busqueda.trim())
  }

  return `/comandas?${qs.toString()}`
}

export default function ComandasView() {
  const [searchParams, setSearchParams] = useSearchParams()
  const urlSelectedId = Number(searchParams.get('id')) || null
  const urlFecha = searchParams.get('fecha')

  const hoyPeru = getHoyPeru()

  const [fechaFiltro, setFechaFiltro] = useState(() => urlFecha || hoyPeru)
  const [filtroEstado, setFiltroEstado] = useState('todas')
  const [filtroTipo, setFiltroTipo] = useState('todos')
  const [filtroComprobante, setFiltroComprobante] = useState('todos')
  const [busquedaInput, setBusquedaInput] = useState('')
  const [busqueda, setBusqueda] = useState('')

  const [items, setItems] = useState([])
  const [meta, setMeta] = useState({
    current_page: 1,
    total: 0,
    has_more: false,
    resumen_dia: null,
  })
  const [selectedId, setSelectedId] = useState(urlSelectedId)

  const sentinelRef = useRef(null)
  const loadingPageRef = useRef(false)

  const { loading, execute: fetchPage } = useFetch(
    '/comandas',
    'GET',
    null,
    false
  )

  useEffect(() => {
    const timer = setTimeout(() => {
      setBusqueda(busquedaInput)
    }, 280)
    return () => clearTimeout(timer)
  }, [busquedaInput])

  const cargarPagina = useCallback(
    async (targetPage, replace = false) => {
      if (loadingPageRef.current) return
      loadingPageRef.current = true
      try {
        const url = buildComandasUrl({
          page: targetPage,
          fechaFiltro,
          filtroEstado,
          filtroTipo,
          filtroComprobante,
          busqueda,
        })
        const res = await fetchPage({ url, method: 'GET' })
        const nuevos = res?.data || []
        const nuevoMeta = res?.meta || {
          current_page: targetPage,
          total: nuevos.length,
          has_more: false,
          resumen_dia: null,
        }

        setItems((prev) => {
          if (replace) return nuevos
          const vistos = new Set(prev.map((c) => c.id))
          return [...prev, ...nuevos.filter((c) => !vistos.has(c.id))]
        })
        setMeta(nuevoMeta)
      } finally {
        loadingPageRef.current = false
      }
    },
    [
      fetchPage,
      fechaFiltro,
      filtroEstado,
      filtroTipo,
      filtroComprobante,
      busqueda,
    ]
  )

  useEffect(() => {
    cargarPagina(1, true)
  }, [cargarPagina])

  useEffect(() => {
    function onGlobalRefresh() {
      cargarPagina(1, true)
    }
    window.addEventListener('app:refresh', onGlobalRefresh)
    return () => window.removeEventListener('app:refresh', onGlobalRefresh)
  }, [cargarPagina])

  useEffect(() => {
    const node = sentinelRef.current
    if (!node || !meta.has_more) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !loadingPageRef.current) {
          cargarPagina(meta.current_page + 1, false)
        }
      },
      { rootMargin: '160px' }
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [meta.has_more, meta.current_page, cargarPagina])

  const activeComandaId =
    (selectedId && items.some((c) => c.id === selectedId) ? selectedId : null) ||
    items[0]?.id ||
    null

  function cambiarDia(nuevaFecha) {
    setFechaFiltro(nuevaFecha)
    setSelectedId(null)
    const nextParams = {}
    if (nuevaFecha) nextParams.fecha = nuevaFecha
    setSearchParams(nextParams, { replace: true })
  }

  function seleccionarComanda(id) {
    setSelectedId(id)
    const nextParams = { id: String(id) }
    if (fechaFiltro) nextParams.fecha = fechaFiltro
    setSearchParams(nextParams, { replace: true })
  }

  function handleComandaMutated() {
    cargarPagina(1, true)
  }

  const esHoyPeru = fechaFiltro === hoyPeru
  const resumenDia = meta.resumen_dia

  return (
    <div className="space-y-5">
      {/* Cabecera de Día en Hora Peruana + Filtro por Día */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200/85 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-2 py-0.5 font-mono text-[10px] font-medium text-white uppercase">
              <IconCalendar className="size-3" />
              {esHoyPeru ? 'Hoy' : fechaFiltro ? 'Filtro diario' : 'Historial'}
            </span>
          </div>
          <h2 className="mt-1 text-base font-semibold tracking-tight text-zinc-950">
            {formatearDiaLargoPeru(fechaFiltro)}
          </h2>

          {resumenDia && (
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500 tabular-nums">
              <span>
                Pre-cuentas:{' '}
                <strong className="text-zinc-900">{resumenDia.precuentas}</strong>
              </span>
              <span>
                Boletas:{' '}
                <strong className="text-zinc-900">{resumenDia.boletas}</strong>
              </span>
              <span>
                Facturas:{' '}
                <strong className="text-zinc-900">{resumenDia.facturas}</strong>
              </span>
              <span>
                Cobrado:{' '}
                <strong className="text-zinc-900">
                  S/ {Number(resumenDia.total_pagado || 0).toFixed(2)}
                </strong>
              </span>
              <span>
                Por cobrar:{' '}
                <strong className="text-zinc-900">
                  S/ {Number(resumenDia.total_por_cobrar || 0).toFixed(2)}
                </strong>
              </span>
            </div>
          )}
        </div>

        {/* Selector de Fecha */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => cambiarDia(desplazarFecha(fechaFiltro || hoyPeru, -1))}
            title="Día anterior"
            className="inline-flex size-9 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950"
          >
            <IconChevronLeft className="size-4" />
          </button>

          <input
            type="date"
            value={fechaFiltro}
            onChange={(e) => cambiarDia(e.target.value)}
            className="h-9 rounded-xl border border-zinc-200 bg-zinc-50/60 px-3 font-mono text-xs font-medium text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
          />

          <button
            type="button"
            onClick={() => cambiarDia(desplazarFecha(fechaFiltro || hoyPeru, 1))}
            title="Día siguiente"
            className="inline-flex size-9 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950"
          >
            <IconChevronRight className="size-4" />
          </button>

          {!esHoyPeru && (
            <button
              type="button"
              onClick={() => cambiarDia(hoyPeru)}
              className="h-9 rounded-xl bg-zinc-900 px-3 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
            >
              Ir a Hoy
            </button>
          )}

          {fechaFiltro && (
            <button
              type="button"
              onClick={() => cambiarDia('')}
              className="h-9 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-950"
            >
              Todas las fechas
            </button>
          )}
        </div>
      </div>

      {/* Cuerpo dividido: Tabla paginada + Inspector de Pre-cuenta/Comprobante */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_430px]">
        <div className="space-y-4">
          {/* Filtros secundarios */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200/70 bg-zinc-100/80 p-1">
              {[
                { id: 'todas', label: 'Todas' },
                { id: 'en_preparacion', label: 'En cocina' },
                { id: 'entregada', label: 'Entregado' },
                { id: 'pagada', label: 'Pagado' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFiltroEstado(f.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all ${
                    filtroEstado === f.id
                      ? 'bg-white text-zinc-950 shadow-2xs'
                      : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex flex-1 flex-wrap items-center justify-end gap-2 sm:flex-initial">
              <div className="relative flex-1 sm:w-44">
                <IconSearch className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-zinc-400" />
                <input
                  type="search"
                  placeholder="Código, mesa, RUC..."
                  value={busquedaInput}
                  onChange={(e) => setBusquedaInput(e.target.value)}
                  className="h-8.5 w-full rounded-xl border border-zinc-200 bg-white pr-3 pl-8 text-xs text-zinc-900 placeholder:text-zinc-400 shadow-2xs focus:border-zinc-900 focus:outline-none"
                />
              </div>

              <select
                value={filtroComprobante}
                onChange={(e) => setFiltroComprobante(e.target.value)}
                className="h-8.5 rounded-xl border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 shadow-2xs focus:border-zinc-900 focus:outline-none"
              >
                <option value="todos">Doc: Todos</option>
                <option value="precuenta">Pre-cuentas</option>
                <option value="boleta">Boletas</option>
                <option value="factura">Facturas</option>
              </select>

              <select
                value={filtroTipo}
                onChange={(e) => setFiltroTipo(e.target.value)}
                className="h-8.5 rounded-xl border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 shadow-2xs focus:border-zinc-900 focus:outline-none"
              >
                <option value="todos">Canal: Todos</option>
                <option value="salon">Salón</option>
                <option value="llevar">Para llevar</option>
                <option value="delivery">Delivery</option>
              </select>
            </div>
          </div>

          {/* Lista paginada */}
          {loading && items.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-12 text-center">
              <div className="mx-auto mb-3 size-4 animate-spin rounded-full border-2 border-zinc-200 border-t-zinc-900" />
              <p className="text-xs font-medium text-zinc-500">
                Cargando comandas del día...
              </p>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-12 text-center">
              <IconReceipt className="mx-auto mb-2.5 size-6 text-zinc-300" />
              <p className="text-sm font-medium text-zinc-700">
                No hay comandas registradas en esta fecha
              </p>
              <p className="mt-0.5 text-xs text-zinc-400">
                Puedes cambiar de día con el calendario superior o abrir una nueva pre-cuenta
              </p>
            </div>
          ) : (
            <div>
              <div className="overflow-hidden rounded-2xl border border-zinc-200/85 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
                <div className="hidden grid-cols-[125px_1fr_125px_95px] gap-3 border-b border-zinc-100 bg-zinc-50/70 px-4 py-2.5 text-[11px] font-medium tracking-wider text-zinc-400 uppercase sm:grid">
                  <span>Comanda / Doc</span>
                  <span>Mesa · Fecha y Hora</span>
                  <span>Estado</span>
                  <span className="text-right">Total</span>
                </div>

                <div className="divide-y divide-zinc-100">
                  {items.map((cmd) => {
                    const isSelected = activeComandaId === cmd.id
                    const esPreCuenta = cmd.estado !== 'pagada'
                    const tipoDoc = esPreCuenta
                      ? 'precuenta'
                      : cmd.tipo_comprobante || 'boleta'

                    return (
                      <div
                        key={cmd.id}
                        onClick={() => seleccionarComanda(cmd.id)}
                        className={`relative grid cursor-pointer grid-cols-[1fr_auto] items-center gap-3 px-4 py-3.5 transition-colors sm:grid-cols-[125px_1fr_125px_95px] ${
                          isSelected
                            ? 'bg-zinc-50/95'
                            : 'hover:bg-zinc-50/50'
                        }`}
                      >
                        {isSelected && (
                          <span className="absolute inset-y-2 left-0 w-0.5 rounded-r bg-zinc-950" />
                        )}

                        <div>
                          <div className="font-mono text-xs font-semibold text-zinc-950 tabular-nums">
                            {cmd.codigo}
                          </div>
                          <span
                            className={`mt-0.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-medium ${
                              tipoDoc === 'precuenta'
                                ? 'bg-zinc-100 text-zinc-600'
                                : 'bg-zinc-900 text-white'
                            }`}
                          >
                            {cmd.numero_comprobante ||
                              COMPROBANTE_BADGE[tipoDoc] ||
                              tipoDoc}
                          </span>
                        </div>

                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-zinc-900">
                            {cmd.tipo === 'salon'
                              ? cmd.mesa?.numero || 'Salón'
                              : cmd.tipo === 'llevar'
                                ? 'Para llevar'
                                : 'Delivery'}
                            <span className="font-normal text-zinc-400">
                              {' '}
                              · {cmd.mozo?.name}
                            </span>
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-500 tabular-nums">
                            <span className="inline-flex items-center gap-1 font-medium text-zinc-600">
                              <IconClock className="size-3 text-zinc-400" />
                              {formatearFechaCortaPeru(
                                cmd.fecha,
                                cmd.created_at
                              )}{' '}
                              · {formatearHoraPeru(cmd.hora, cmd.created_at)}
                            </span>
                            <span className="text-zinc-300">·</span>
                            <span>{cmd.detalles_count ?? 0} ítems</span>
                          </div>
                        </div>

                        <div>
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-white px-2.5 py-0.5 text-[11px] font-medium text-zinc-700">
                            <span
                              className={`size-1.5 rounded-full ${
                                DOT_ESTADO[cmd.estado] || 'bg-zinc-400'
                              }`}
                            />
                            {ESTADO_LABELS[cmd.estado] || cmd.estado}
                          </span>
                        </div>

                        <div className="text-right text-sm font-semibold text-zinc-950 tabular-nums">
                          S/ {Number(cmd.total).toFixed(2)}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div
                ref={sentinelRef}
                className="mt-3 flex items-center justify-between px-1 text-xs text-zinc-400"
              >
                <span className="tabular-nums">
                  Mostrando {items.length} de {meta.total} registros
                </span>
                {meta.has_more && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => cargarPagina(meta.current_page + 1, false)}
                    className="rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 shadow-2xs hover:bg-zinc-50 disabled:opacity-50"
                  >
                    {loading ? 'Cargando...' : 'Cargar más'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Panel lateral lazy de Pre-cuenta / Boleta / Factura */}
        <Suspense
          fallback={
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-10 text-center text-xs text-zinc-400">
              Cargando pre-cuenta...
            </div>
          }
        >
          <ComandaDetallePanel
            comandaId={activeComandaId}
            onComandaMutated={handleComandaMutated}
          />
        </Suspense>
      </div>
    </div>
  )
}
