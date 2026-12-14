import { useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { IconPlus, IconSearch, IconUsers } from './Icons'
import useFetch from '../hooks/useFetch'
import useRestaurant from '../hooks/useRestaurant'

export default function AdminCatalogoView() {
  const {
    user,
    mesas,
    categorias,
    productos,
    refetchBootstrap,
    mostrarMensaje,
  } = useRestaurant()

  const [tab, setTab] = useState('platos') // platos | mesas

  // Estado formulario Plato
  const [editandoPlato, setEditandoPlato] = useState(null)
  const [nombrePlato, setNombrePlato] = useState('')
  const [categoriaId, setCategoriaId] = useState('')
  const [precio, setPrecio] = useState('')
  const [stockActual, setStockActual] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [disponible, setDisponible] = useState(true)
  const [sugerencias, setSugerencias] = useState([])
  const [inputSugerencia, setInputSugerencia] = useState('')
  const [busquedaPlato, setBusquedaPlato] = useState('')
  const [filtroCat, setFiltroCat] = useState('todas')

  // Estado mini-formulario Categoría
  const [mostrarNuevaCat, setMostrarNuevaCat] = useState(false)
  const [nombreCat, setNombreCat] = useState('')
  const [areaCat, setAreaCat] = useState('cocina')

  // Estado formulario Mesa
  const [editandoMesa, setEditandoMesa] = useState(null)
  const [numeroMesa, setNumeroMesa] = useState('')
  const [capacidadMesa, setCapacidadMesa] = useState('4')

  const { loading: guardando, execute: executeAdmin } = useFetch(
    null,
    'POST',
    null,
    false
  )

  const categoriaSeleccionada =
    categoriaId || (categorias[0]?.id ? String(categorias[0].id) : '')

  const productosFiltrados = useMemo(() => {
    return productos.filter((p) => {
      if (filtroCat !== 'todas' && p.categoria_id !== Number(filtroCat)) {
        return false
      }
      if (busquedaPlato.trim()) {
        const q = busquedaPlato.toLowerCase()
        return (
          p.nombre.toLowerCase().includes(q) ||
          (p.descripcion || '').toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [productos, filtroCat, busquedaPlato])

  // Bloqueo estricto en cliente si no es admin
  if (user?.rol !== 'admin') {
    return <Navigate to="/salon" replace />
  }

  function limpiarFormPlato() {
    setEditandoPlato(null)
    setNombrePlato('')
    setPrecio('')
    setStockActual('')
    setDescripcion('')
    setDisponible(true)
    setSugerencias([])
    setInputSugerencia('')
  }

  function cargarPlatoParaEditar(plato) {
    setEditandoPlato(plato)
    setNombrePlato(plato.nombre || '')
    setCategoriaId(String(plato.categoria_id))
    setPrecio(String(Number(plato.precio || 0)))
    setStockActual(
      plato.stock_actual !== null && plato.stock_actual !== undefined
        ? String(plato.stock_actual)
        : ''
    )
    setDescripcion(plato.descripcion || '')
    setDisponible(Boolean(plato.disponible))
    setSugerencias(Array.isArray(plato.sugerencias) ? plato.sugerencias : [])
    setInputSugerencia('')
  }

  function agregarSugerenciaLista() {
    const partes = inputSugerencia
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    if (partes.length === 0) return

    setSugerencias((prev) => {
      const existentes = new Set(prev.map((p) => p.toLowerCase()))
      const nuevas = partes.filter((p) => !existentes.has(p.toLowerCase()))
      return [...prev, ...nuevas]
    })
    setInputSugerencia('')
  }

  function quitarSugerencia(idx) {
    setSugerencias((prev) => prev.filter((_, i) => i !== idx))
  }

  async function handleGuardarPlato(e) {
    e.preventDefault()

    // Si escribió algo en la caja de sugerencia sin pulsar "+", lo incluimos también
    let listaFinalSugerencias = [...sugerencias]
    if (inputSugerencia.trim()) {
      const extras = inputSugerencia
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
      const existentes = new Set(
        listaFinalSugerencias.map((p) => p.toLowerCase())
      )
      extras.forEach((ex) => {
        if (!existentes.has(ex.toLowerCase())) {
          listaFinalSugerencias.push(ex)
        }
      })
    }

    const payload = {
      categoria_id: Number(categoriaSeleccionada),
      nombre: nombrePlato.trim(),
      descripcion: descripcion.trim() || null,
      precio: Number(precio),
      stock_actual: stockActual.trim() === '' ? null : Number(stockActual),
      disponible,
      sugerencias:
        listaFinalSugerencias.length > 0 ? listaFinalSugerencias : null,
    }

    try {
      if (editandoPlato) {
        await executeAdmin({
          url: `/admin/productos/${editandoPlato.id}`,
          method: 'PATCH',
          body: payload,
        })
        mostrarMensaje('success', `Plato '${payload.nombre}' actualizado.`)
      } else {
        await executeAdmin({
          url: '/admin/productos',
          method: 'POST',
          body: payload,
        })
        mostrarMensaje('success', `Plato '${payload.nombre}' agregado a la carta.`)
      }
      limpiarFormPlato()
      refetchBootstrap()
    } catch (err) {
      mostrarMensaje('error', err.message)
    }
  }

  async function handleToggleDisponible(plato) {
    try {
      await executeAdmin({
        url: `/admin/productos/${plato.id}`,
        method: 'PATCH',
        body: { disponible: !plato.disponible },
      })
      refetchBootstrap()
    } catch (err) {
      mostrarMensaje('error', err.message)
    }
  }

  async function handleEliminarPlato(plato) {
    if (
      !window.confirm(
        `¿Retirar '${plato.nombre}' de la carta? Las comandas anteriores no se verán afectadas.`
      )
    ) {
      return
    }
    try {
      await executeAdmin({
        url: `/admin/productos/${plato.id}`,
        method: 'DELETE',
      })
      if (editandoPlato?.id === plato.id) limpiarFormPlato()
      refetchBootstrap()
      mostrarMensaje('success', `Plato '${plato.nombre}' retirado.`)
    } catch (err) {
      mostrarMensaje('error', err.message)
    }
  }

  async function handleCrearCategoria(e) {
    e.preventDefault()
    if (!nombreCat.trim()) return
    try {
      const nueva = await executeAdmin({
        url: '/admin/categorias',
        method: 'POST',
        body: {
          nombre: nombreCat.trim(),
          area_preparacion: areaCat,
        },
      })
      setNombreCat('')
      setMostrarNuevaCat(false)
      setCategoriaId(String(nueva.id))
      refetchBootstrap()
      mostrarMensaje('success', `Categoría '${nueva.nombre}' creada.`)
    } catch (err) {
      mostrarMensaje('error', err.message)
    }
  }

  function limpiarFormMesa() {
    setEditandoMesa(null)
    setNumeroMesa('')
    setCapacidadMesa('4')
  }

  async function handleGuardarMesa(e) {
    e.preventDefault()
    const payload = {
      numero: numeroMesa.trim(),
      capacidad: Number(capacidadMesa) || 4,
    }

    try {
      if (editandoMesa) {
        await executeAdmin({
          url: `/admin/mesas/${editandoMesa.id}`,
          method: 'PATCH',
          body: payload,
        })
        mostrarMensaje('success', `${payload.numero} actualizada.`)
      } else {
        await executeAdmin({
          url: '/admin/mesas',
          method: 'POST',
          body: payload,
        })
        mostrarMensaje('success', `${payload.numero} agregada al salón.`)
      }
      limpiarFormMesa()
      refetchBootstrap()
    } catch (err) {
      mostrarMensaje('error', err.message)
    }
  }

  async function handleEliminarMesa(mesa) {
    if (!window.confirm(`¿Eliminar '${mesa.numero}' del salón?`)) return
    try {
      await executeAdmin({
        url: `/admin/mesas/${mesa.id}`,
        method: 'DELETE',
      })
      if (editandoMesa?.id === mesa.id) limpiarFormMesa()
      refetchBootstrap()
      mostrarMensaje('success', `${mesa.numero} eliminada.`)
    } catch (err) {
      mostrarMensaje('error', err.message)
    }
  }

  return (
    <div className="space-y-6">
      {/* Selector de sección administrativa */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-xl border border-zinc-200/70 bg-zinc-100/80 p-1">
          <button
            type="button"
            onClick={() => setTab('platos')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all ${
              tab === 'platos'
                ? 'bg-white text-zinc-950 shadow-2xs'
                : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            Platos y sugerencias ({productos.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('mesas')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all ${
              tab === 'mesas'
                ? 'bg-white text-zinc-950 shadow-2xs'
                : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            Mesas del salón ({mesas.length})
          </button>
        </div>

        <span className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-500">
          Acceso exclusivo · Administrador
        </span>
      </div>

      {tab === 'platos' ? (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[390px_1fr]">
          {/* Formulario Crear / Editar Plato */}
          <div className="sticky top-20 rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-[0_4px_20px_-8px_rgba(0,0,0,0.05)]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-950">
                {editandoPlato ? 'Editar plato' : 'Agregar nuevo plato'}
              </h2>
              {editandoPlato && (
                <button
                  type="button"
                  onClick={limpiarFormPlato}
                  className="text-xs font-medium text-zinc-500 hover:text-zinc-900"
                >
                  Cancelar
                </button>
              )}
            </div>

            <form onSubmit={handleGuardarPlato} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">
                  Nombre del plato o bebida
                </label>
                <input
                  type="text"
                  required
                  maxLength={150}
                  placeholder="Ej. Tallarín Saltado Criollo"
                  value={nombrePlato}
                  onChange={(e) => setNombrePlato(e.target.value)}
                  className="h-9 w-full rounded-xl border border-zinc-200 bg-zinc-50/40 px-3 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-medium text-zinc-700">
                    Categoría
                  </label>
                  <button
                    type="button"
                    onClick={() => setMostrarNuevaCat((v) => !v)}
                    className="text-[11px] font-medium text-zinc-500 underline decoration-zinc-300 underline-offset-2 hover:text-zinc-900"
                  >
                    {mostrarNuevaCat ? 'Cerrar' : '+ Nueva categoría'}
                  </button>
                </div>
                <select
                  value={categoriaSeleccionada}
                  onChange={(e) => setCategoriaId(e.target.value)}
                  required
                  className="h-9 w-full rounded-xl border border-zinc-200 bg-zinc-50/40 px-2.5 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                >
                  {categorias.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre} ({c.area_preparacion})
                    </option>
                  ))}
                </select>

                {mostrarNuevaCat && (
                  <div className="mt-2 rounded-xl border border-zinc-200 bg-zinc-50 p-2.5">
                    <div className="grid grid-cols-[1fr_105px] gap-1.5">
                      <input
                        type="text"
                        placeholder="Nombre categoría..."
                        value={nombreCat}
                        onChange={(e) => setNombreCat(e.target.value)}
                        className="h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs focus:border-zinc-900 focus:outline-none"
                      />
                      <select
                        value={areaCat}
                        onChange={(e) => setAreaCat(e.target.value)}
                        className="h-8 rounded-lg border border-zinc-200 bg-white px-2 text-xs focus:border-zinc-900 focus:outline-none"
                      >
                        <option value="cocina">Cocina</option>
                        <option value="ninguna">Directo</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      disabled={guardando || !nombreCat.trim()}
                      onClick={handleCrearCategoria}
                      className="mt-2 h-7.5 w-full rounded-lg bg-zinc-900 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-45"
                    >
                      Guardar categoría
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700">
                    Precio (S/)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.10"
                    placeholder="0.00"
                    value={precio}
                    onChange={(e) => setPrecio(e.target.value)}
                    className="h-9 w-full rounded-xl border border-zinc-200 bg-zinc-50/40 px-3 text-xs tabular-nums focus:border-zinc-900 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700">
                    Stock directo (opcional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="Vacío = por receta"
                    value={stockActual}
                    onChange={(e) => setStockActual(e.target.value)}
                    className="h-9 w-full rounded-xl border border-zinc-200 bg-zinc-50/40 px-3 text-xs tabular-nums focus:border-zinc-900 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">
                  Descripción (opcional)
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  placeholder="Ingredientes o presentación..."
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50/40 p-2.5 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                />
              </div>

              {/* Sugerencias personalizadas del plato (opcional / puede quedar vacío) */}
              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/60 p-3">
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-semibold text-zinc-800">
                    Sugerencias personalizadas
                  </label>
                  {sugerencias.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setSugerencias([])}
                      className="text-[11px] font-medium text-zinc-500 hover:text-zinc-950"
                    >
                      Dejar vacío
                    </button>
                  ) : (
                    <span className="text-[10px] text-zinc-400">
                      Opcional (vacío)
                    </span>
                  )}
                </div>
                <p className="mb-2 text-[11px] text-zinc-500">
                  Aparecerán como notas rápidas al pedir este plato, o puedes dejarlo sin sugerencias.
                </p>

                <div className="flex gap-1.5">
                  <input
                    type="text"
                    maxLength={80}
                    placeholder="Ej. Término medio, Sin cebolla..."
                    value={inputSugerencia}
                    onChange={(e) => setInputSugerencia(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        agregarSugerenciaLista()
                      }
                    }}
                    className="h-8 flex-1 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs focus:border-zinc-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={agregarSugerenciaLista}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-800 hover:border-zinc-900 hover:bg-zinc-900 hover:text-white"
                  >
                    <IconPlus className="size-3" />
                    <span>Añadir</span>
                  </button>
                </div>

                {sugerencias.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {sugerencias.map((sug, idx) => (
                      <span
                        key={`${sug}-${idx}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-800"
                      >
                        <span>{sug}</span>
                        <button
                          type="button"
                          onClick={() => quitarSugerencia(idx)}
                          className="text-zinc-400 hover:text-zinc-950"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-zinc-700">
                <input
                  type="checkbox"
                  checked={disponible}
                  onChange={(e) => setDisponible(e.target.checked)}
                  className="rounded border-zinc-300"
                />
                Disponible en carta para pedidos
              </label>

              <button
                type="submit"
                disabled={guardando || !nombrePlato.trim() || !precio}
                className="inline-flex h-9.5 w-full items-center justify-center rounded-xl bg-zinc-900 px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-zinc-800 disabled:opacity-45"
              >
                {guardando
                  ? 'Guardando...'
                  : editandoPlato
                    ? 'Guardar cambios del plato'
                    : 'Agregar plato a la carta'}
              </button>
            </form>
          </div>

          {/* Catálogo administrable */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200/70 bg-zinc-100/80 p-1">
                <button
                  type="button"
                  onClick={() => setFiltroCat('todas')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                    filtroCat === 'todas'
                      ? 'bg-white text-zinc-950 shadow-2xs'
                      : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  Todas
                </button>
                {categorias.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setFiltroCat(String(c.id))}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                      Number(filtroCat) === c.id
                        ? 'bg-white text-zinc-950 shadow-2xs'
                        : 'text-zinc-500 hover:text-zinc-900'
                    }`}
                  >
                    {c.nombre}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-52">
                <IconSearch className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-zinc-400" />
                <input
                  type="search"
                  placeholder="Buscar plato..."
                  value={busquedaPlato}
                  onChange={(e) => setBusquedaPlato(e.target.value)}
                  className="h-8.5 w-full rounded-xl border border-zinc-200 bg-white pr-3 pl-8 text-xs focus:border-zinc-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200/85 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
              {productosFiltrados.map((plato) => {
                const sugs = Array.isArray(plato.sugerencias)
                  ? plato.sugerencias
                  : []

                return (
                  <div
                    key={plato.id}
                    className={`flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center ${
                      !plato.disponible ? 'bg-zinc-50/70 opacity-65' : ''
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-zinc-950">
                          {plato.nombre}
                        </span>
                        <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-600">
                          {plato.categoria?.nombre}
                        </span>
                        {!plato.disponible && (
                          <span className="rounded-md bg-zinc-200 px-2 py-0.5 text-[10px] font-medium text-zinc-700">
                            Pausado
                          </span>
                        )}
                      </div>

                      {plato.descripcion && (
                        <p className="text-xs text-zinc-500">
                          {plato.descripcion}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {sugs.length > 0 ? (
                          sugs.map((s) => (
                            <span
                              key={s}
                              className="rounded-md border border-zinc-200/80 bg-zinc-50 px-2 py-0.5 text-[10px] font-medium text-zinc-600"
                            >
                              Sugerencia: {s}
                            </span>
                          ))
                        ) : (
                          <span className="text-[11px] text-zinc-400">
                            Sin sugerencias personalizadas (vacío)
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <div className="text-right">
                        <div className="text-sm font-semibold text-zinc-950 tabular-nums">
                          S/ {Number(plato.precio).toFixed(2)}
                        </div>
                        <div className="text-[11px] text-zinc-400">
                          {plato.stock_actual !== null
                            ? `Stock: ${plato.stock_actual}`
                            : 'Por receta'}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => cargarPlatoParaEditar(plato)}
                          className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:border-zinc-900 hover:text-zinc-950"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleDisponible(plato)}
                          className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50"
                        >
                          {plato.disponible ? 'Pausar' : 'Activar'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEliminarPlato(plato)}
                          className="rounded-lg px-2 py-1.5 text-xs font-medium text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          Retirar
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Pestaña Mesas del Salón */
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[340px_1fr]">
          <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-[0_4px_20px_-8px_rgba(0,0,0,0.05)]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-950">
                {editandoMesa ? 'Editar mesa' : 'Agregar nueva mesa'}
              </h2>
              {editandoMesa && (
                <button
                  type="button"
                  onClick={limpiarFormMesa}
                  className="text-xs font-medium text-zinc-500 hover:text-zinc-900"
                >
                  Cancelar
                </button>
              )}
            </div>

            <form onSubmit={handleGuardarMesa} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">
                  Nombre o código de mesa
                </label>
                <input
                  type="text"
                  required
                  maxLength={20}
                  placeholder="Ej. Mesa 7, Terraza 3, Barra 3"
                  value={numeroMesa}
                  onChange={(e) => setNumeroMesa(e.target.value)}
                  className="h-9 w-full rounded-xl border border-zinc-200 bg-zinc-50/40 px-3 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">
                  Capacidad (personas)
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  max="30"
                  value={capacidadMesa}
                  onChange={(e) => setCapacidadMesa(e.target.value)}
                  className="h-9 w-full rounded-xl border border-zinc-200 bg-zinc-50/40 px-3 text-xs tabular-nums focus:border-zinc-900 focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={guardando || !numeroMesa.trim()}
                className="inline-flex h-9.5 w-full items-center justify-center rounded-xl bg-zinc-900 px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-zinc-800 disabled:opacity-45"
              >
                {guardando
                  ? 'Guardando...'
                  : editandoMesa
                    ? 'Actualizar mesa'
                    : 'Agregar mesa'}
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {mesas.map((mesa) => {
              const ocupada = Boolean(mesa.comanda_activa)
              return (
                <div
                  key={mesa.id}
                  className="flex items-center justify-between rounded-2xl border border-zinc-200/85 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
                >
                  <div>
                    <div className="text-sm font-semibold text-zinc-950">
                      {mesa.numero}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-500">
                      <IconUsers className="size-3.5 text-zinc-400" />
                      <span>{mesa.capacidad} personas</span>
                      <span>·</span>
                      <span className="capitalize">{mesa.estado}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditandoMesa(mesa)
                        setNumeroMesa(mesa.numero)
                        setCapacidadMesa(String(mesa.capacidad))
                      }}
                      className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:border-zinc-900 hover:text-zinc-950"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      disabled={ocupada}
                      title={
                        ocupada
                          ? 'No se puede eliminar mientras tenga una comanda activa'
                          : 'Eliminar mesa'
                      }
                      onClick={() => handleEliminarMesa(mesa)}
                      className="rounded-lg px-2 py-1 text-xs font-medium text-zinc-400 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
