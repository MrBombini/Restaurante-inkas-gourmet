import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  IconBag,
  IconChef,
  IconClock,
  IconGrid,
  IconPlus,
  IconReceipt,
  IconTruck,
  IconUsers,
} from './Icons'
import useFetch from '../hooks/useFetch'
import useRestaurant from '../hooks/useRestaurant'
import { formatearHoraPeru } from '../utils/peruDateTime'

const ESTADO_COMANDA_LABEL = {
  en_preparacion: 'En cocina',
  entregada: 'Entregado',
}

const DOT_MESA = {
  libre: 'bg-emerald-500',
  ocupada: 'bg-amber-500',
  reservada: 'bg-zinc-400',
}

export default function SalonView() {
  const navigate = useNavigate()
  const { mesas, resumen, refetchBootstrap, mostrarMensaje } = useRestaurant()
  const { execute: executeMesa } = useFetch(null, 'PATCH', null, false)
  const [filtroMesa, setFiltroMesa] = useState('todas')

  async function handleToggleReservaMesa(mesa, nuevoEstado) {
    try {
      await executeMesa({
        url: `/mesas/${mesa.id}/estado`,
        method: 'PATCH',
        body: { estado: nuevoEstado },
      })
      refetchBootstrap()
    } catch (err) {
      mostrarMensaje('error', err.message)
    }
  }

  const mesasFiltradas = mesas.filter((m) =>
    filtroMesa === 'todas' ? true : m.estado === filtroMesa
  )

  const totalMesas = mesas.length || 1
  const ocupadasPct = Math.round(
    ((resumen?.mesas_ocupadas ?? 0) / totalMesas) * 100
  )

  return (
    <div className="space-y-6">
      {/* Bento KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Disponibles</span>
            <span className="size-2 rounded-full bg-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums">
            {resumen?.mesas_libres ?? 0}
          </div>
          <div className="mt-1 text-[11px] text-zinc-400">
            de {mesas.length} mesas en salón
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Ocupación</span>
            <IconGrid className="size-3.5 text-zinc-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums">
              {resumen?.mesas_ocupadas ?? 0}
            </span>
            <span className="font-mono text-xs text-zinc-400 tabular-nums">
              {ocupadasPct}%
            </span>
          </div>
          <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-zinc-100">
            <div
              className="h-full rounded-full bg-zinc-900 transition-all duration-300"
              style={{ width: `${ocupadasPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Pre-cuentas hoy</span>
            <IconReceipt className="size-3.5 text-zinc-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums">
            {resumen?.precuentas_hoy ?? resumen?.comandas_activas ?? 0}
          </div>
          <div className="mt-1 text-[11px] text-zinc-400">
            {resumen?.comandas_activas ?? 0} activas ahora
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>En preparación</span>
            <IconChef className="size-3.5 text-zinc-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums">
            {resumen?.pendientes_cocina ?? 0}
          </div>
          <div className="mt-1 text-[11px] text-zinc-400">
            platos en cocina
          </div>
        </div>

        <div className="col-span-2 rounded-2xl border border-zinc-900 bg-zinc-950 p-4 text-white shadow-xs lg:col-span-1">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
            <span>Cobrado hoy</span>
            <span className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
              {resumen?.comandas_pagadas_hoy ?? 0} cuentas
            </span>
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-tight text-white tabular-nums">
            S/ {Number(resumen?.ventas_hoy_total ?? 0).toFixed(2)}
          </div>
          <div className="mt-1 text-[11px] text-zinc-400">
            día {resumen?.fecha_hoy_peru || 'actual'}
          </div>
        </div>
      </div>

      {/* Barra de controles del salón */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-xl border border-zinc-200/70 bg-zinc-100/80 p-1">
          {[
            { id: 'todas', label: `Todas (${mesas.length})` },
            { id: 'libre', label: `Libres (${resumen?.mesas_libres ?? 0})` },
            { id: 'ocupada', label: `Ocupadas (${resumen?.mesas_ocupadas ?? 0})` },
            { id: 'reservada', label: `Reservadas (${resumen?.mesas_reservadas ?? 0})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFiltroMesa(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                filtroMesa === tab.id
                  ? 'bg-white text-zinc-950 shadow-2xs'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              navigate('/nuevo-pedido', {
                state: { tipo: 'llevar', mesaId: '', resetAt: Date.now() },
              })
            }
            className="inline-flex h-8.5 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 shadow-2xs transition-all hover:border-zinc-300 hover:bg-zinc-50"
          >
            <IconBag className="size-3.5 text-zinc-500" />
            <span>Para llevar</span>
          </button>

          <button
            type="button"
            onClick={() =>
              navigate('/nuevo-pedido', {
                state: { tipo: 'delivery', mesaId: '', resetAt: Date.now() },
              })
            }
            className="inline-flex h-8.5 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 shadow-2xs transition-all hover:border-zinc-300 hover:bg-zinc-50"
          >
            <IconTruck className="size-3.5 text-zinc-500" />
            <span>Delivery</span>
          </button>
        </div>
      </div>

      {/* Mapa de mesas */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {mesasFiltradas.map((mesa) => {
          const activa = mesa.comanda_activa

          return (
            <div
              key={mesa.id}
              className={`group flex flex-col justify-between rounded-2xl border bg-white p-4 transition-all duration-200 ${
                activa
                  ? 'border-zinc-900/25 shadow-[0_4px_20px_-6px_rgba(0,0,0,0.08)] ring-1 ring-zinc-900/5'
                  : 'border-zinc-200/80 shadow-[0_1px_2px_rgba(0,0,0,0.02)] hover:border-zinc-300 hover:shadow-xs'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold tracking-tight text-zinc-950">
                      {mesa.numero}
                    </h3>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-400">
                      <IconUsers className="size-3.5" />
                      <span>{mesa.capacidad} personas</span>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-zinc-50 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700 capitalize">
                    <span
                      className={`size-1.5 rounded-full ${
                        DOT_MESA[mesa.estado] || 'bg-zinc-400'
                      }`}
                    />
                    {mesa.estado}
                  </span>
                </div>

                {activa ? (
                  <div className="mt-3.5 rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-3">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-semibold text-zinc-900">
                          {activa.codigo}
                        </span>
                        <span className="rounded bg-zinc-200/70 px-1.5 py-0.5 text-[10px] font-medium text-zinc-700 uppercase">
                          {activa.tipo_comprobante || 'precuenta'}
                        </span>
                      </div>
                      <span className="font-medium text-zinc-600">
                        {ESTADO_COMANDA_LABEL[activa.estado] || activa.estado}
                      </span>
                    </div>

                    <div className="mt-2 flex items-baseline justify-between">
                      <span className="truncate text-xs text-zinc-500">
                        {activa.mozo?.name}
                      </span>
                      <span className="text-sm font-semibold text-zinc-950 tabular-nums">
                        S/ {Number(activa.total).toFixed(2)}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between border-t border-zinc-200/60 pt-2 text-[11px] text-zinc-400 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <IconClock className="size-3" />
                        {formatearHoraPeru(activa.hora, activa.created_at)}
                      </span>
                      <span>{activa.detalles_count ?? 0} ítems</span>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 rounded-xl border border-dashed border-zinc-200/80 px-3 py-4 text-center text-xs text-zinc-400">
                    {mesa.estado === 'reservada'
                      ? 'Mesa reservada · lista para abrir'
                      : 'Disponible para abrir pre-cuenta'}
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center gap-2">
                {activa ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          `/comandas?id=${activa.id}${
                            activa.fecha ? `&fecha=${activa.fecha}` : ''
                          }`
                        )
                      }
                      className="inline-flex h-8.5 flex-1 items-center justify-center rounded-xl bg-zinc-900 px-3 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
                    >
                      Ver comanda
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        navigate('/nuevo-pedido', {
                          state: { comandaDestino: activa, resetAt: Date.now() },
                        })
                      }
                      className="inline-flex h-8.5 items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-50"
                    >
                      <IconPlus className="size-3.5" />
                      <span>Ítem</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        navigate('/nuevo-pedido', {
                          state: {
                            tipo: 'salon',
                            mesaId: String(mesa.id),
                            resetAt: Date.now(),
                          },
                        })
                      }
                      className="inline-flex h-8.5 flex-1 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 text-xs font-medium text-zinc-900 transition-all hover:border-zinc-900 hover:bg-zinc-900 hover:text-white"
                    >
                      Abrir mesa
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleToggleReservaMesa(
                          mesa,
                          mesa.estado === 'reservada' ? 'libre' : 'reservada'
                        )
                      }
                      className="inline-flex h-8.5 items-center justify-center rounded-xl px-2.5 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
                    >
                      {mesa.estado === 'reservada' ? 'Liberar' : 'Reservar'}
                    </button>
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
