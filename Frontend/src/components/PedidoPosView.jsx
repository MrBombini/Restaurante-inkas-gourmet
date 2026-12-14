import { useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { IconPlus, IconSearch } from './Icons'
import useFetch from '../hooks/useFetch'
import useRestaurant from '../hooks/useRestaurant'

const AREA_LABEL = {
  cocina: 'Cocina',
  bar: 'Bebida',
  ninguna: 'Directo',
}

function PosBuilder({
  user,
  mesas,
  categorias,
  productos,
  mozos,
  initialTipo,
  initialMesaId,
  initialComandaDestino,
}) {
  const navigate = useNavigate()
  const { refetchBootstrap, mostrarMensaje } = useRestaurant()
  const { loading: submitting, execute: executePos } = useFetch(
    '/comandas',
    'POST',
    null,
    false
  )

  const [comandaDestino, setComandaDestino] = useState(
    initialComandaDestino || null
  )
  const [tipo, setTipo] = useState(initialTipo || 'salon')
  const [mesaId, setMesaId] = useState(initialMesaId || '')
  const [mozoId, setMozoId] = useState(
    mozos.some((m) => m.id === user?.id)
      ? user.id
      : mozos[0]?.id || user?.id || ''
  )
  const [categoriaActiva, setCategoriaActiva] = useState('todas')
  const [busqueda, setBusqueda] = useState('')
  const [carrito, setCarrito] = useState([])
  const [descuento, setDescuento] = useState('0')
  const [observaciones, setObservaciones] = useState('')

  const mesasDisponibles = useMemo(
    () => mesas.filter((m) => !m.comanda_activa),
    [mesas]
  )

  const cantidadesPorProducto = useMemo(() => {
    const map = {}
    carrito.forEach((item) => {
      map[item.producto.id] = (map[item.producto.id] || 0) + item.cantidad
    })
    return map
  }, [carrito])

  const productosFiltrados = useMemo(() => {
    return productos.filter((p) => {
      if (!p.disponible) return false
      if (
        categoriaActiva !== 'todas' &&
        p.categoria_id !== Number(categoriaActiva)
      ) {
        return false
      }
      if (busqueda.trim()) {
        const q = busqueda.toLowerCase()
        return (
          p.nombre.toLowerCase().includes(q) ||
          (p.descripcion || '').toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [productos, categoriaActiva, busqueda])

  function agregarAlCarrito(producto) {
    if (producto.stock_actual !== null && producto.stock_actual <= 0) return

    setCarrito((prev) => {
      const totalEnCarrito = prev
        .filter((i) => i.producto.id === producto.id)
        .reduce((s, i) => s + i.cantidad, 0)

      if (
        producto.stock_actual !== null &&
        totalEnCarrito >= producto.stock_actual
      ) {
        return prev
      }

      const idx = prev.findIndex(
        (item) => item.producto.id === producto.id && item.nota_cocina === ''
      )
      if (idx >= 0) {
        const copia = [...prev]
        copia[idx] = { ...copia[idx], cantidad: copia[idx].cantidad + 1 }
        return copia
      }
      return [
        ...prev,
        {
          uid: `${producto.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          producto,
          cantidad: 1,
          nota_cocina: '',
        },
      ]
    })
  }

  function cambiarCantidad(uid, delta) {
    setCarrito((prev) =>
      prev
        .map((item) => {
          if (item.uid !== uid) return item
          const nueva = item.cantidad + delta
          if (nueva <= 0) return null
          if (
            item.producto.stock_actual !== null &&
            nueva > item.producto.stock_actual
          ) {
            return item
          }
          return { ...item, cantidad: nueva }
        })
        .filter(Boolean)
    )
  }

  function actualizarNota(uid, nota) {
    setCarrito((prev) =>
      prev.map((item) =>
        item.uid === uid ? { ...item, nota_cocina: nota } : item
      )
    )
  }

  function agregarChipNota(uid, chip) {
    setCarrito((prev) =>
      prev.map((item) => {
        if (item.uid !== uid) return item
        const actual = item.nota_cocina.trim()
        if (actual.toLowerCase().includes(chip.toLowerCase())) return item
        return {
          ...item,
          nota_cocina: actual ? `${actual}, ${chip}` : chip,
        }
      })
    )
  }

  const subtotal = useMemo(
    () =>
      carrito.reduce(
        (acc, item) => acc + Number(item.producto.precio) * item.cantidad,
        0
      ),
    [carrito]
  )
  const descNum = Math.min(Math.max(0, Number(descuento) || 0), subtotal)
  const total = Math.max(0, subtotal - descNum)
  const totalUnidades = carrito.reduce((s, i) => s + i.cantidad, 0)

  async function handleConfirmar(e) {
    e.preventDefault()
    if (carrito.length === 0) return

    const detalles = carrito.map((item) => ({
      producto_id: item.producto.id,
      cantidad: item.cantidad,
      nota_cocina: item.nota_cocina.trim() || null,
    }))

    try {
      if (comandaDestino) {
        const actualizada = await executePos({
          url: `/comandas/${comandaDestino.id}/detalles`,
          method: 'POST',
          body: { detalles },
        })
        refetchBootstrap()
        mostrarMensaje('success', `Ítems agregados a pre-cuenta ${actualizada.codigo}.`)
        navigate(
          `/comandas?id=${actualizada.id}${
            actualizada.fecha ? `&fecha=${actualizada.fecha}` : ''
          }`
        )
        return
      }

      const creada = await executePos({
        url: '/comandas',
        method: 'POST',
        body: {
          tipo,
          mesa_id: tipo === 'salon' ? Number(mesaId) || null : null,
          mozo_id: Number(mozoId) || user?.id,
          descuento: descNum,
          observaciones: observaciones.trim() || null,
          enviar_cocina: true,
          detalles,
        },
      })

      refetchBootstrap()
      mostrarMensaje(
        'success',
        `Pre-cuenta ${creada.codigo} abierta${
          creada.hora ? ` (${creada.hora.slice(0, 5)})` : ''
        }.`
      )
      navigate(
        `/comandas?id=${creada.id}${creada.fecha ? `&fecha=${creada.fecha}` : ''}`
      )
    } catch (err) {
      mostrarMensaje('error', err.message)
    }
  }

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_400px]">
      {/* Catálogo de Carta */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200/70 bg-zinc-100/80 p-1">
            <button
              type="button"
              onClick={() => setCategoriaActiva('todas')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                categoriaActiva === 'todas'
                  ? 'bg-white text-zinc-950 shadow-2xs'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              Todos
            </button>
            {categorias.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoriaActiva(cat.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                  Number(categoriaActiva) === cat.id
                    ? 'bg-white text-zinc-950 shadow-2xs'
                    : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                {cat.nombre}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-60">
            <IconSearch className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              placeholder="Buscar plato o bebida..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="h-9 w-full rounded-xl border border-zinc-200 bg-white pr-3 pl-8.5 text-xs text-zinc-900 placeholder:text-zinc-400 shadow-2xs transition-colors focus:border-zinc-900 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {productosFiltrados.map((prod) => {
            const agotado =
              prod.stock_actual !== null && prod.stock_actual <= 0
            const area = prod.categoria?.area_preparacion || 'cocina'
            const enCarrito = cantidadesPorProducto[prod.id] || 0

            return (
              <button
                key={prod.id}
                type="button"
                disabled={agotado}
                onClick={() => agregarAlCarrito(prod)}
                className={`group relative flex flex-col justify-between rounded-2xl border bg-white p-4 text-left transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-45 ${
                  enCarrito > 0
                    ? 'border-zinc-900/40 ring-1 ring-zinc-900/5'
                    : 'border-zinc-200/80 shadow-[0_1px_2px_rgba(0,0,0,0.02)] hover:border-zinc-300 hover:shadow-xs'
                }`}
              >
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-medium tracking-wider text-zinc-400 uppercase">
                      {AREA_LABEL[area] || area}
                      {prod.stock_actual !== null
                        ? ` · ${prod.stock_actual} disp.`
                        : ''}
                    </span>

                    {enCarrito > 0 && (
                      <span className="inline-flex size-5 items-center justify-center rounded-full bg-zinc-900 font-mono text-[10px] font-semibold text-white tabular-nums">
                        {enCarrito}
                      </span>
                    )}
                  </div>

                  <div className="text-sm font-semibold tracking-tight text-zinc-950">
                    {prod.nombre}
                  </div>

                  {prod.descripcion && (
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-500">
                      {prod.descripcion}
                    </p>
                  )}

                  {Array.isArray(prod.sugerencias) &&
                    prod.sugerencias.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {prod.sugerencias.slice(0, 3).map((sug) => (
                          <span
                            key={sug}
                            className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500"
                          >
                            {sug}
                          </span>
                        ))}
                      </div>
                    )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3">
                  <span className="text-sm font-semibold text-zinc-950 tabular-nums">
                    S/ {Number(prod.precio).toFixed(2)}
                  </span>
                  <span className="flex size-7 items-center justify-center rounded-lg border border-zinc-200/80 bg-zinc-50 text-zinc-600 transition-colors group-hover:border-zinc-900 group-hover:bg-zinc-900 group-hover:text-white">
                    <IconPlus className="size-3.5" />
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Ticket / Pre-cuenta lateral */}
      <form
        onSubmit={handleConfirmar}
        className="sticky top-20 rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-[0_6px_24px_-8px_rgba(0,0,0,0.06)]"
      >
        {comandaDestino ? (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 p-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-900">
                <span>Agregar a Pre-cuenta</span>
                <span className="font-mono">{comandaDestino.codigo}</span>
              </div>
              <div className="mt-0.5 text-[11px] text-zinc-500">
                {comandaDestino.mesa
                  ? comandaDestino.mesa.numero
                  : comandaDestino.tipo}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setComandaDestino(null)}
              className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Nueva
            </button>
          </div>
        ) : (
          <div className="mb-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-900">
                Nueva Pre-cuenta
              </span>
              <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-500">
                Luego definible a Boleta/Factura
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1 rounded-xl border border-zinc-200/70 bg-zinc-100/80 p-1">
              {[
                { id: 'salon', label: 'Salón' },
                { id: 'llevar', label: 'Llevar' },
                { id: 'delivery', label: 'Delivery' },
              ].map((op) => (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => setTipo(op.id)}
                  className={`rounded-lg py-1.5 text-xs font-medium transition-all ${
                    tipo === op.id
                      ? 'bg-white text-zinc-950 shadow-2xs'
                      : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  {op.label}
                </button>
              ))}
            </div>

            <div
              className={`grid gap-2.5 ${
                tipo === 'salon' ? 'grid-cols-2' : 'grid-cols-1'
              }`}
            >
              {tipo === 'salon' && (
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-500">
                    Mesa
                  </label>
                  <select
                    value={mesaId}
                    onChange={(e) => setMesaId(e.target.value)}
                    required
                    className="h-9 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-2.5 text-xs font-medium text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                  >
                    <option value="">Seleccionar...</option>
                    {mesasDisponibles.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.numero} ({m.capacidad}p)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-500">
                  Mozo
                </label>
                <select
                  value={mozoId}
                  onChange={(e) => setMozoId(e.target.value)}
                  required
                  className="h-9 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-2.5 text-xs font-medium text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                >
                  {mozos.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-zinc-100 pt-3 text-[11px] font-medium tracking-wider text-zinc-400 uppercase">
          <span>Ítems (P. unitario y total)</span>
          <span className="font-mono tabular-nums">{totalUnidades} und.</span>
        </div>

        {carrito.length === 0 ? (
          <div className="my-3 rounded-xl border border-dashed border-zinc-200 bg-zinc-50/50 px-4 py-9 text-center">
            <p className="text-xs font-medium text-zinc-500">
              Pre-cuenta vacía
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-400">
              Selecciona productos de la carta para armar el pedido
            </p>
          </div>
        ) : (
          <div className="my-3 max-h-80 space-y-2.5 overflow-y-auto pr-1">
            {carrito.map((item) => {
              const unit = Number(item.producto.precio)
              const lineTotal = unit * item.cantidad
              return (
                <div
                  key={item.uid}
                  className="rounded-xl border border-zinc-200/80 bg-zinc-50/50 p-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-zinc-900">
                        {item.producto.nombre}
                      </div>
                      <div className="text-[11px] text-zinc-400 tabular-nums">
                        S/ {unit.toFixed(2)} c/u
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-zinc-950 tabular-nums">
                      S/ {lineTotal.toFixed(2)}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center gap-2">
                    <div className="inline-flex h-7 items-center rounded-lg border border-zinc-200 bg-white">
                      <button
                        type="button"
                        onClick={() => cambiarCantidad(item.uid, -1)}
                        className="flex h-full w-6 items-center justify-center text-xs font-medium text-zinc-600 hover:text-zinc-950"
                      >
                        −
                      </button>
                      <span className="min-w-5 text-center font-mono text-xs font-semibold text-zinc-900 tabular-nums">
                        {item.cantidad}
                      </span>
                      <button
                        type="button"
                        onClick={() => cambiarCantidad(item.uid, 1)}
                        className="flex h-full w-6 items-center justify-center text-xs font-medium text-zinc-600 hover:text-zinc-950"
                      >
                        +
                      </button>
                    </div>

                    <input
                      type="text"
                      placeholder="Nota cocina (ej. sin cebolla)"
                      value={item.nota_cocina}
                      onChange={(e) => actualizarNota(item.uid, e.target.value)}
                      className="h-7 flex-1 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-800 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
                    />
                  </div>

                  {Array.isArray(item.producto?.sugerencias) &&
                    item.producto.sugerencias.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {item.producto.sugerencias.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => agregarChipNota(item.uid, chip)}
                            className="rounded-md border border-zinc-200/80 bg-white px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 transition-colors hover:border-zinc-900 hover:text-zinc-950"
                          >
                            + {chip}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              )
            })}
          </div>
        )}

        {!comandaDestino && (
          <div className="mb-3 grid grid-cols-[96px_1fr] gap-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-500">
                Descuento S/
              </label>
              <input
                type="number"
                min="0"
                step="0.50"
                value={descuento}
                onChange={(e) => setDescuento(e.target.value)}
                className="h-8 w-full rounded-lg border border-zinc-200 bg-zinc-50/50 px-2.5 text-xs tabular-nums focus:border-zinc-900 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-500">
                Observaciones
              </label>
              <input
                type="text"
                placeholder="Observaciones del pedido..."
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
                className="h-8 w-full rounded-lg border border-zinc-200 bg-zinc-50/50 px-2.5 text-xs focus:border-zinc-900 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        )}

        <div className="border-t border-dashed border-zinc-200 pt-3">
          {!comandaDestino && descNum > 0 && (
            <div className="mb-1 flex justify-between text-xs text-zinc-500">
              <span>Descuento aplicado</span>
              <span className="tabular-nums">- S/ {descNum.toFixed(2)}</span>
            </div>
          )}
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-medium text-zinc-500">
              {comandaDestino ? 'Adicional a enviar' : 'Total pre-cuenta'}
            </span>
            <span className="text-xl font-semibold tracking-tight text-zinc-950 tabular-nums">
              S/ {total.toFixed(2)}
            </span>
          </div>
        </div>

        <button
          type="submit"
          disabled={
            submitting ||
            carrito.length === 0 ||
            (!comandaDestino && tipo === 'salon' && !mesaId)
          }
          className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-xl bg-zinc-900 px-4 text-xs font-semibold text-white shadow-xs transition-all hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {submitting
            ? 'Registrando...'
            : comandaDestino
              ? `Enviar ronda a ${comandaDestino.codigo}`
              : 'Registrar Pre-cuenta y Enviar'}
        </button>
      </form>
    </div>
  )
}

export default function PedidoPosView() {
  const location = useLocation()
  const { user, mesas, categorias, productos, mozos } = useRestaurant()
  const navState = location.state || {}

  return (
    <PosBuilder
      key={`${navState.resetAt || 'default'}-${navState.comandaDestino?.id || navState.mesaId || navState.tipo || 'pos'}`}
      user={user}
      mesas={mesas}
      categorias={categorias}
      productos={productos}
      mozos={mozos}
      initialTipo={navState.tipo}
      initialMesaId={navState.mesaId}
      initialComandaDestino={navState.comandaDestino}
    />
  )
}
