import { Suspense, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  IconBox,
  IconChef,
  IconClock,
  IconGrid,
  IconLogout,
  IconPlus,
  IconPlusCircle,
  IconQr,
  IconReceipt,
  IconRefresh,
  IconSliders,
  IconTruck,
  IconUtensils,
} from '../components/Icons'
import useRestaurant from '../hooks/useRestaurant'
import { ROUTES_MAP, canUserAccessRoute } from '../routes/routesMap'
import { getAhoraPeruTexto } from '../utils/peruDateTime'

const NAV_ICONS = {
  grid: IconGrid,
  plus: IconPlusCircle,
  receipt: IconReceipt,
  chef: IconChef,
  sliders: IconSliders,
  box: IconBox,
  qr: IconQr,
  truck: IconTruck,
}

function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
}

function ViewFallback() {
  return (
    <div className="rounded-2xl border border-zinc-200/80 bg-white p-12 text-center shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
      <div className="mx-auto mb-3 size-5 animate-spin rounded-full border-2 border-zinc-200 border-t-zinc-900" />
      <p className="text-xs font-medium text-zinc-500">Cargando módulo...</p>
    </div>
  )
}

export default function MainLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const [relojActual, setRelojActual] = useState(() => getAhoraPeruTexto())

  useEffect(() => {
    const id = setInterval(() => {
      setRelojActual(getAhoraPeruTexto())
    }, 15000)
    return () => clearInterval(id)
  }, [])

  const {
    user,
    logout,
    mesas,
    resumen,
    bootError,
    refetchBootstrap,
    feedback,
    limpiarMensaje,
  } = useRestaurant()

  const currentRoute =
    ROUTES_MAP.find((r) => location.pathname.startsWith(r.path)) || ROUTES_MAP[0]

  const secciones = ['Operación', 'Administración', 'Módulos']
  const activeError = feedback?.type === 'error' ? feedback.text : bootError

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen bg-zinc-50/80 text-zinc-900">
      {/* Sidebar arquitectónico monocromático */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-zinc-200/80 bg-white px-3.5 py-5 lg:flex">
        <div className="flex items-center justify-between px-2.5 pb-5">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-xl bg-zinc-950 text-white shadow-xs">
              <IconUtensils className="size-4" />
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight text-zinc-950">
                Restaurante
              </div>
              <div className="text-[11px] font-medium text-zinc-400">
                Suite Operativa
              </div>
            </div>
          </div>
          <span className="rounded-md border border-zinc-200/80 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-500">
            v1.0
          </span>
        </div>

        <div className="h-px bg-zinc-100" />

        <div className="flex-1 space-y-5 overflow-y-auto py-4">
          {secciones.map((seccion) => {
            const items = ROUTES_MAP.filter(
              (r) => r.section === seccion && canUserAccessRoute(user, r)
            )
            if (items.length === 0) return null

            return (
              <div key={seccion}>
                <div className="mb-1.5 px-2.5 text-[11px] font-medium tracking-wider text-zinc-400 uppercase">
                  {seccion}
                </div>
                <nav className="space-y-0.5">
                  {items.map((route) => {
                    const RouteIcon = NAV_ICONS[route.icon] || IconGrid

                    if (!route.enabled) {
                      return (
                        <div
                          key={route.key}
                          className="flex items-center justify-between rounded-xl px-2.5 py-2 text-[13px] font-medium text-zinc-400/80 select-none"
                        >
                          <span className="flex items-center gap-2.5">
                            <RouteIcon className="size-4 text-zinc-300" />
                            <span>{route.label}</span>
                          </span>
                          <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-400">
                            Pronto
                          </span>
                        </div>
                      )
                    }

                    const badgeValue = route.getBadge
                      ? route.getBadge({ resumen, mesas })
                      : null

                    return (
                      <NavLink
                        key={route.key}
                        to={route.path}
                        className={({ isActive }) =>
                          `group flex items-center justify-between rounded-xl px-2.5 py-2 text-[13px] font-medium transition-all duration-150 ${
                            isActive
                              ? 'bg-zinc-900 text-white shadow-xs'
                              : 'text-zinc-600 hover:bg-zinc-100/80 hover:text-zinc-950'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <span className="flex items-center gap-2.5">
                              <RouteIcon
                                className={`size-4 transition-colors ${
                                  isActive
                                    ? 'text-zinc-200'
                                    : 'text-zinc-400 group-hover:text-zinc-700'
                                }`}
                              />
                              <span>{route.label}</span>
                            </span>
                            {badgeValue !== null && (
                              <span
                                className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                                  isActive
                                    ? 'bg-white/15 text-zinc-100'
                                    : 'bg-zinc-100 text-zinc-600'
                                }`}
                              >
                                {badgeValue}
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    )
                  })}
                </nav>
              </div>
            )
          })}
        </div>

        <div className="mt-auto border-t border-zinc-100 pt-3.5">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-xs font-semibold text-zinc-700 shadow-2xs">
                {getInitials(user?.name)}
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-zinc-900">
                  {user?.name}
                </div>
                <div className="truncate text-[11px] text-zinc-500 capitalize">
                  {user?.rol} · {user?.dni}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Cerrar sesión"
              className="flex size-8 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white hover:text-zinc-900"
            >
              <IconLogout className="size-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Área principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Cabecera superior con efecto cristal */}
        <header className="sticky top-0 z-20 border-b border-zinc-200/80 bg-white/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
            <div>
              <h1 className="text-base font-semibold tracking-tight text-zinc-950">
                {currentRoute?.title || 'Salón'}
              </h1>
              {currentRoute?.subtitle && (
                <p className="hidden text-xs text-zinc-500 sm:block">
                  {currentRoute.subtitle}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="hidden items-center gap-1.5 rounded-xl border border-zinc-200/80 bg-zinc-50/80 px-3 py-1.5 text-xs font-medium text-zinc-600 tabular-nums md:inline-flex">
                <IconClock className="size-3.5 text-zinc-400" />
                <span>{relojActual}</span>
              </div>

              <button
                type="button"
                onClick={() => {
                  refetchBootstrap()
                  window.dispatchEvent(new CustomEvent('app:refresh'))
                }}
                className="inline-flex h-8.5 items-center gap-1.5 rounded-xl border border-zinc-200/90 bg-white px-3 text-xs font-medium text-zinc-700 shadow-2xs transition-all hover:border-zinc-300 hover:bg-zinc-50"
              >
                <IconRefresh className="size-3.5 text-zinc-500" />
                <span className="hidden sm:inline">Sincronizar</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  navigate('/nuevo-pedido', {
                    state: { tipo: 'salon', mesaId: '', resetAt: Date.now() },
                  })
                }
                className="inline-flex h-8.5 items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 text-xs font-medium text-white shadow-xs transition-all hover:bg-zinc-800 active:scale-[0.99]"
              >
                <IconPlus className="size-3.5" />
                <span>Nueva comanda</span>
              </button>
            </div>
          </div>

          {/* Navegación móvil compacta */}
          <div className="flex items-center justify-between gap-1 overflow-x-auto border-t border-zinc-100 px-4 py-2 lg:hidden">
            <div className="flex items-center gap-1">
              {ROUTES_MAP.filter(
                (r) => r.enabled && canUserAccessRoute(user, r)
              ).map((route) => (
                <NavLink
                  key={route.key}
                  to={route.path}
                  className={({ isActive }) =>
                    `rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-zinc-900 text-white'
                        : 'text-zinc-600 hover:bg-zinc-100'
                    }`
                  }
                >
                  {route.label}
                </NavLink>
              ))}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg px-2 py-1 text-xs font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
            >
              Salir
            </button>
          </div>
        </header>

        {/* Notificaciones discretas */}
        {(feedback || activeError) && (
          <div className="mx-auto mt-4 w-full max-w-7xl px-5 sm:px-8">
            <div
              className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-medium shadow-2xs ${
                activeError
                  ? 'border-rose-200 bg-rose-50/80 text-rose-800'
                  : 'border-zinc-200 bg-white text-zinc-800'
              }`}
            >
              <span className="flex items-center gap-2">
                <span
                  className={`size-1.5 rounded-full ${
                    activeError ? 'bg-rose-500' : 'bg-emerald-500'
                  }`}
                />
                {activeError || feedback?.text}
              </span>
              {feedback && (
                <button
                  type="button"
                  onClick={limpiarMensaje}
                  className="ml-4 text-zinc-400 transition-colors hover:text-zinc-900"
                >
                  Cerrar
                </button>
              )}
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-6 sm:px-8">
          <Suspense fallback={<ViewFallback />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
