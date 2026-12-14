import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  IconCheck,
  IconClock,
  IconPlus,
  IconPrinter,
  IconReceipt,
} from './Icons'
import useFetch from '../hooks/useFetch'
import useRestaurant from '../hooks/useRestaurant'
import {
  formatearFechaCortaPeru,
  formatearHoraPeru,
} from '../utils/peruDateTime'
import { imprimirComanda } from '../utils/printComanda'

const ESTADO_LABELS = {
  en_preparacion: 'En cocina',
  entregada: 'Entregado',
  pagada: 'Pagado',
  anulada: 'Anulado',
}

const DOC_LABEL = {
  precuenta: 'Pre-cuenta',
  boleta: 'Boleta de Venta',
  factura: 'Factura Electrónica',
}

function LineaPlato({ det, mostrarHoraAdicional = false }) {
  return (
    <div className="py-2.5">
      <div className="flex items-start justify-between gap-3 text-xs">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="inline-flex min-w-5 items-center justify-center rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-zinc-800 tabular-nums">
              {det.cantidad}x
            </span>
            <span className="font-semibold text-zinc-900">
              {det.producto?.nombre}
            </span>
            {mostrarHoraAdicional && (
              <span className="rounded bg-zinc-100 px-1.5 py-0.2 font-mono text-[10px] text-zinc-500 tabular-nums">
                Ronda {det.ronda || 2} · {formatearHoraPeru(null, det.created_at)}
              </span>
            )}
          </div>
          <div className="mt-0.5 ml-7 text-[11px] text-zinc-500 tabular-nums">
            Precio unit.: S/ {Number(det.precio_unitario).toFixed(2)} c/u
          </div>
        </div>

        <span className="font-semibold text-zinc-950 tabular-nums">
          S/ {Number(det.subtotal).toFixed(2)}
        </span>
      </div>

      {det.nota_cocina && (
        <div className="mt-1.5 ml-7 rounded-lg border border-zinc-200/70 bg-zinc-50 px-2.5 py-1 text-[11px] text-zinc-600">
          ↳ {det.nota_cocina}
        </div>
      )}
    </div>
  )
}

function EditorCuentaComanda({ comanda, onGuardar, disabled }) {
  const [editDescuento, setEditDescuento] = useState(
    String(Number(comanda.descuento || 0))
  )
  const [editObs, setEditObs] = useState(comanda.observaciones || '')

  return (
    <div className="my-3 space-y-2 rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-3">
      <div className="grid grid-cols-[90px_1fr_auto] items-end gap-2">
        <div>
          <label className="mb-1 block text-[10px] font-medium tracking-wider text-zinc-500 uppercase">
            Desc. S/
          </label>
          <input
            type="number"
            min="0"
            step="0.50"
            value={editDescuento}
            onChange={(e) => setEditDescuento(e.target.value)}
            disabled={disabled}
            className="h-8 w-full rounded-lg border border-zinc-200 bg-white px-2 text-xs tabular-nums focus:border-zinc-900 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] font-medium tracking-wider text-zinc-500 uppercase">
            Observaciones
          </label>
          <input
            type="text"
            value={editObs}
            onChange={(e) => setEditObs(e.target.value)}
            placeholder="Observaciones del pedido..."
            disabled={disabled}
            className="h-8 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs focus:border-zinc-900 focus:outline-none"
          />
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            onGuardar({
              descuento: Number(editDescuento) || 0,
              observaciones: editObs.trim() || null,
            })
          }
          className="h-8 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-900 hover:bg-zinc-900 hover:text-white disabled:opacity-50"
        >
          Guardar
        </button>
      </div>
    </div>
  )
}

function SelectorComprobanteCobro({
  comanda,
  disabled,
  puedeCobrar,
  onCobrarConComprobante,
  onAnular,
}) {
  // Sin botón de Pre-cuenta: para pagar solo se elige entre Boleta o Factura
  const [tipoDoc, setTipoDoc] = useState(
    comanda.tipo_comprobante === 'factura' ? 'factura' : 'boleta'
  )
  const [documento, setDocumento] = useState(comanda.cliente_documento || '')
  const [nombre, setNombre] = useState(comanda.cliente_nombre || '')

  const opciones = [
    { id: 'boleta', label: 'Boleta' },
    { id: 'factura', label: 'Factura' },
  ]

  const faltaRucFactura = tipoDoc === 'factura' && !documento.trim()
  const botonPagoDeshabilitado = disabled || !puedeCobrar || faltaRucFactura

  const textoBotonPago = !puedeCobrar
    ? 'Pago bloqueado (falta entregar)'
    : `Cobrar con ${tipoDoc === 'factura' ? 'Factura' : 'Boleta'}`

  function handleCobrar() {
    if (botonPagoDeshabilitado) return
    onCobrarConComprobante({
      tipo_comprobante: tipoDoc,
      cliente_documento: documento.trim() || null,
      cliente_nombre: nombre.trim() || null,
    })
  }

  return (
    <div className="mt-3.5 space-y-3 rounded-xl border border-zinc-200/80 bg-zinc-50/60 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
          Emitir comprobante y cobrar
        </span>
        {!puedeCobrar && (
          <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800">
            En cocina / sin entregar
          </span>
        )}
      </div>

      {!puedeCobrar && (
        <div className="rounded-lg border border-zinc-200/80 bg-white px-2.5 py-2 text-[11px] text-zinc-500">
          El pago está deshabilitado mientras el pedido esté en preparación. Marca el pedido como <strong>entregado</strong> para habilitar el cobro.
        </div>
      )}

      <div className="grid grid-cols-2 gap-1 rounded-xl border border-zinc-200/70 bg-zinc-200/50 p-1">
        {opciones.map((op) => (
          <button
            key={op.id}
            type="button"
            disabled={!puedeCobrar || disabled}
            onClick={() => setTipoDoc(op.id)}
            className={`rounded-lg py-1.5 text-xs font-medium transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
              tipoDoc === op.id
                ? 'bg-white text-zinc-950 shadow-2xs'
                : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            {op.label}
          </button>
        ))}
      </div>

      {puedeCobrar && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[125px_1fr]">
          <div>
            <label className="mb-1 block text-[10px] font-medium text-zinc-500 uppercase">
              {tipoDoc === 'factura' ? 'RUC (obligatorio)' : 'DNI (opcional)'}
            </label>
            <input
              type="text"
              maxLength={20}
              placeholder={tipoDoc === 'factura' ? '20XXXXXXXXX' : '8 dígitos'}
              value={documento}
              onChange={(e) => setDocumento(e.target.value)}
              className="h-8 w-full rounded-lg border border-zinc-200 bg-white px-2.5 font-mono text-xs focus:border-zinc-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-medium text-zinc-500 uppercase">
              {tipoDoc === 'factura' ? 'Razón Social' : 'Cliente (opcional)'}
            </label>
            <input
              type="text"
              maxLength={150}
              placeholder={
                tipoDoc === 'factura' ? 'Empresa SAC' : 'Nombre del cliente'
              }
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="h-8 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs focus:border-zinc-900 focus:outline-none"
            />
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          disabled={botonPagoDeshabilitado}
          onClick={handleCobrar}
          className="inline-flex h-9.5 flex-1 items-center justify-center rounded-xl bg-zinc-900 px-3 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500 disabled:shadow-none"
        >
          {textoBotonPago}
        </button>

        {onAnular && (
          <button
            type="button"
            disabled={disabled}
            onClick={onAnular}
            className="inline-flex h-9.5 items-center justify-center rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
          >
            Anular
          </button>
        )}
      </div>
    </div>
  )
}

export default function ComandaDetallePanel({ comandaId, onComandaMutated }) {
  const navigate = useNavigate()
  const { refetchBootstrap, mostrarMensaje } = useRestaurant()

  const {
    data: comanda,
    loading,
    refetch: refetchDetalle,
  } = useFetch(
    comandaId ? `/comandas/${comandaId}` : null,
    'GET',
    null,
    Boolean(comandaId)
  )

  const { loading: mutating, execute: executePatch } = useFetch(
    null,
    'PATCH',
    null,
    false
  )

  if (!comandaId) {
    return (
      <div className="sticky top-20 rounded-2xl border border-zinc-200/80 bg-white p-10 text-center shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
        <IconReceipt className="mx-auto mb-2 size-6 text-zinc-300" />
        <p className="text-xs font-medium text-zinc-500">
          Selecciona una comanda para inspeccionar o imprimir
        </p>
      </div>
    )
  }

  if (loading && !comanda) {
    return (
      <div className="sticky top-20 rounded-2xl border border-zinc-200/80 bg-white p-10 text-center">
        <div className="mx-auto mb-2.5 size-4 animate-spin rounded-full border-2 border-zinc-200 border-t-zinc-900" />
        <p className="text-xs text-zinc-400">Cargando comanda...</p>
      </div>
    )
  }

  if (!comanda) return null

  const cerrada = ['pagada', 'anulada'].includes(comanda.estado)
  const estaEntregada = comanda.estado === 'entregada'
  // En cocina y Entregado se consideran siempre Pre-cuenta; al ser Pagado pasa a Boleta o Factura
  const tipoDocActual =
    comanda.estado === 'pagada'
      ? comanda.tipo_comprobante || 'boleta'
      : 'precuenta'

  async function sincronizarTrasCambio(actualizada, textoExito) {
    refetchDetalle()
    refetchBootstrap()
    onComandaMutated?.(actualizada)
    if (textoExito) mostrarMensaje('success', textoExito)
  }

  async function handleMarcarTodoEntregado() {
    try {
      const actualizada = await executePatch({
        url: `/comandas/${comanda.id}/estado`,
        method: 'PATCH',
        body: { estado: 'entregada' },
      })
      await sincronizarTrasCambio(
        actualizada,
        `Pedido ${actualizada.codigo} entregado por completo. Ya puedes cobrar con Boleta o Factura.`
      )
    } catch (err) {
      mostrarMensaje('error', err.message)
    }
  }

  async function handleCobrarConComprobante(datosDoc) {
    try {
      const actualizada = await executePatch({
        url: `/comandas/${comanda.id}/estado`,
        method: 'PATCH',
        body: {
          estado: 'pagada',
          ...datosDoc,
        },
      })
      const etiqueta =
        actualizada.numero_comprobante ||
        DOC_LABEL[actualizada.tipo_comprobante] ||
        'Comprobante'
      await sincronizarTrasCambio(
        actualizada,
        `${actualizada.codigo} cobrada (${etiqueta}).`
      )
    } catch (err) {
      mostrarMensaje('error', err.message)
    }
  }

  async function handleAnularComanda() {
    if (!window.confirm(`¿Anular comanda ${comanda.codigo}?`)) return
    try {
      const actualizada = await executePatch({
        url: `/comandas/${comanda.id}/estado`,
        method: 'PATCH',
        body: { estado: 'anulada' },
      })
      await sincronizarTrasCambio(actualizada, `${actualizada.codigo} anulada.`)
    } catch (err) {
      mostrarMensaje('error', err.message)
    }
  }

  async function handleActualizarCuenta(payload) {
    try {
      const actualizada = await executePatch({
        url: `/comandas/${comanda.id}`,
        method: 'PATCH',
        body: payload,
      })
      await sincronizarTrasCambio(actualizada, 'Cuenta actualizada.')
    } catch (err) {
      mostrarMensaje('error', err.message)
    }
  }

  const detallesVisibles = (comanda.detalles || []).filter(
    (d) => d.estado_cocina !== 'cancelado'
  )

  const platosIniciales = detallesVisibles.filter(
    (d) => !d.es_adicional && (d.ronda || 1) === 1
  )
  const platosAdicionales = detallesVisibles.filter(
    (d) => Boolean(d.es_adicional) || (d.ronda || 1) > 1
  )

  return (
    <div className="sticky top-20 rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-[0_6px_24px_-8px_rgba(0,0,0,0.06)]">
      {/* Cabecera de Comanda / Comprobante + Botones de Impresión */}
      <div className="border-b border-zinc-100 pb-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-semibold text-zinc-950">
                {comanda.codigo}
              </span>
              <span
                className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                  tipoDocActual === 'precuenta'
                    ? 'border border-zinc-200 bg-zinc-50 text-zinc-700'
                    : 'bg-zinc-900 text-white'
                }`}
              >
                {DOC_LABEL[tipoDocActual] || 'Pre-cuenta'}
                {comanda.numero_comprobante
                  ? ` · ${comanda.numero_comprobante}`
                  : ''}
              </span>
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
              <span className="font-medium text-zinc-700 capitalize">
                {comanda.tipo === 'salon'
                  ? comanda.mesa?.numero || 'Salón'
                  : comanda.tipo}
              </span>
              <span>·</span>
              <span>Mozo: {comanda.mozo?.name}</span>
            </div>

            <div className="mt-1 flex items-center gap-1.5 text-[11px] text-zinc-400 tabular-nums">
              <IconClock className="size-3" />
              <span>
                {formatearFechaCortaPeru(comanda.fecha, comanda.created_at)} ·{' '}
                {formatearHoraPeru(comanda.hora, comanda.created_at)}
              </span>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-zinc-50 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700">
            <span
              className={`size-1.5 rounded-full ${
                comanda.estado === 'anulada'
                  ? 'bg-rose-500'
                  : comanda.estado === 'en_preparacion'
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
              }`}
            />
            {ESTADO_LABELS[comanda.estado] || comanda.estado}
          </span>
        </div>

        {/* Barra de acciones rápidas: Imprimir cuenta / Imprimir comanda cocina / Agregar plato */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => imprimirComanda(comanda, 'cuenta')}
            className="inline-flex h-7.5 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-800 shadow-2xs transition-colors hover:border-zinc-900 hover:bg-zinc-900 hover:text-white"
          >
            <IconPrinter className="size-3.5" />
            <span>
              {comanda.estado === 'pagada'
                ? 'Imprimir comprobante'
                : 'Imprimir cuenta'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => imprimirComanda(comanda, 'cocina')}
            className="inline-flex h-7.5 items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-100"
          >
            <IconPrinter className="size-3.5 text-zinc-500" />
            <span>Ticket cocina</span>
          </button>

          {!cerrada && (
            <button
              type="button"
              onClick={() =>
                navigate('/nuevo-pedido', {
                  state: { comandaDestino: comanda, resetAt: Date.now() },
                })
              }
              className="ml-auto inline-flex h-7.5 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-900 hover:bg-zinc-900 hover:text-white"
            >
              <IconPlus className="size-3" />
              <span>Agregar plato</span>
            </button>
          )}
        </div>

        {(comanda.cliente_documento || comanda.cliente_nombre) && (
          <div className="mt-3 rounded-xl border border-zinc-200/70 bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
            <span className="font-medium text-zinc-800">Cliente:</span>{' '}
            {comanda.cliente_nombre || '—'}
            {comanda.cliente_documento && (
              <span className="ml-1.5 font-mono text-zinc-500">
                ({comanda.cliente_documento})
              </span>
            )}
          </div>
        )}
      </div>

      {/* Platos separados: Pedido inicial vs Agregados después */}
      <div className="mt-2">
        <div className="flex items-center justify-between py-1.5 text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
          <span>
            {platosAdicionales.length > 0
              ? `Pedido inicial (${platosIniciales.length})`
              : 'Descripción / Precio unitario'}
          </span>
          <span>Importe</span>
        </div>

        <div className="max-h-80 overflow-y-auto pr-0.5">
          <div className="divide-y divide-zinc-100">
            {platosIniciales.map((det) => (
              <LineaPlato key={det.id} det={det} />
            ))}
          </div>

          {platosAdicionales.length > 0 && (
            <div className="pt-1">
              <div className="my-2.5 flex items-center gap-2.5">
                <div className="h-px flex-1 border-t border-dashed border-zinc-300" />
                <span className="rounded-full border border-zinc-200 bg-zinc-100 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-zinc-700 uppercase">
                  Agregados después ({platosAdicionales.length})
                </span>
                <div className="h-px flex-1 border-t border-dashed border-zinc-300" />
              </div>

              <div className="divide-y divide-zinc-100">
                {platosAdicionales.map((det) => (
                  <LineaPlato key={det.id} det={det} mostrarHoraAdicional />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Observaciones y descuento */}
      {!cerrada ? (
        <EditorCuentaComanda
          key={`${comanda.id}-${comanda.descuento}-${comanda.observaciones || ''}`}
          comanda={comanda}
          disabled={mutating}
          onGuardar={handleActualizarCuenta}
        />
      ) : (
        <div className="my-3 rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-3 py-2 text-xs text-zinc-600">
          <span className="font-semibold text-zinc-800">Observaciones: </span>
          {comanda.observaciones || 'Sin observaciones registradas.'}
        </div>
      )}

      {/* Resumen Total */}
      <div className="space-y-1 border-t border-dashed border-zinc-200 pt-3 text-xs">
        <div className="flex justify-between text-zinc-500">
          <span>Subtotal</span>
          <span className="tabular-nums">
            S/ {Number(comanda.subtotal).toFixed(2)}
          </span>
        </div>
        {Number(comanda.descuento) > 0 && (
          <div className="flex justify-between text-zinc-500">
            <span>Descuento</span>
            <span className="tabular-nums">
              - S/ {Number(comanda.descuento).toFixed(2)}
            </span>
          </div>
        )}
        <div className="flex items-baseline justify-between pt-1.5">
          <span className="text-xs font-medium text-zinc-600">Total</span>
          <span className="text-xl font-semibold tracking-tight text-zinc-950 tabular-nums">
            S/ {Number(comanda.total).toFixed(2)}
          </span>
        </div>
      </div>

      {/* Confirmación global de entrega en 1 solo clic */}
      {!cerrada && !estaEntregada && (
        <button
          type="button"
          disabled={mutating}
          onClick={handleMarcarTodoEntregado}
          className="mt-3.5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-3 text-xs font-semibold text-white shadow-xs transition-all hover:bg-zinc-800 disabled:opacity-50"
        >
          <IconCheck className="size-3.5" />
          <span>Marcar como entregado</span>
        </button>
      )}

      {/* Selector directo Boleta / Factura (sin botón Pre-cuenta y bloqueado hasta entregar) */}
      {!cerrada && (
        <SelectorComprobanteCobro
          key={`cobro-${comanda.id}-${comanda.estado}`}
          comanda={comanda}
          disabled={mutating}
          puedeCobrar={estaEntregada}
          onCobrarConComprobante={handleCobrarConComprobante}
          onAnular={handleAnularComanda}
        />
      )}
    </div>
  )
}
