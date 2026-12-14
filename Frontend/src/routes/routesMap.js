import { lazy } from 'react'

// Carga diferida (Code-Splitting) de cada vista para reducir el bundle inicial
export const LoginPage = lazy(() => import('../components/LoginView'))

export const ROUTES_MAP = [
  {
    key: 'salon',
    path: '/salon',
    label: 'Salón',
    title: 'Control de Salón',
    subtitle: 'Ocupación de mesas en tiempo real y apertura rápida de cuentas',
    icon: 'grid',
    section: 'Operación',
    enabled: true,
    component: lazy(() => import('../components/SalonView')),
    getBadge: ({ resumen, mesas }) =>
      `${resumen?.mesas_ocupadas ?? 0}/${mesas.length}`,
  },
  {
    key: 'pos',
    path: '/nuevo-pedido',
    label: 'Nuevo pedido',
    title: 'Punto de Venta',
    subtitle: 'Carta activa, precios congelados y sugerencias por plato',
    icon: 'plus',
    section: 'Operación',
    enabled: true,
    component: lazy(() => import('../components/PedidoPosView')),
  },
  {
    key: 'comandas',
    path: '/comandas',
    label: 'Comandas',
    title: 'Comandas y Caja',
    subtitle: 'Seguimiento diario paginado, ajustes de cuenta y cobro',
    icon: 'receipt',
    section: 'Operación',
    enabled: true,
    component: lazy(() => import('../components/ComandasView')),
    getBadge: ({ resumen }) => resumen?.comandas_activas ?? 0,
  },
  {
    key: 'cocina',
    path: '/cocina',
    label: 'Cocina',
    title: 'Cocina',
    subtitle: 'Comandas activas en preparación',
    icon: 'chef',
    section: 'Operación',
    enabled: true,
    component: lazy(() => import('../components/CocinaBarView')),
    getBadge: ({ resumen }) =>
      resumen?.comandas_en_cocina ?? resumen?.pendientes_cocina ?? 0,
  },
  {
    key: 'admin-catalogo',
    path: '/administracion',
    label: 'Carta y mesas',
    title: 'Administración de Carta y Mesas',
    subtitle: 'Gestión exclusiva para administrador: mesas, platos y sugerencias personalizadas',
    icon: 'sliders',
    section: 'Administración',
    roles: ['admin'],
    enabled: true,
    component: lazy(() => import('../components/AdminCatalogoView')),
  },
  {
    key: 'inventario',
    path: '/inventario',
    label: 'Inventario',
    title: 'Inventario',
    icon: 'box',
    section: 'Módulos',
    enabled: false,
  },
  {
    key: 'asistencias',
    path: '/asistencias-qr',
    label: 'Asistencias QR',
    title: 'Asistencias QR',
    icon: 'qr',
    section: 'Módulos',
    enabled: false,
  },
  {
    key: 'proveedores',
    path: '/proveedores',
    label: 'Proveedores',
    title: 'Proveedores',
    icon: 'truck',
    section: 'Módulos',
    enabled: false,
  },
]

export const ENABLED_ROUTES = ROUTES_MAP.filter((r) => r.enabled)

export function canUserAccessRoute(user, route) {
  if (!route.roles || route.roles.length === 0) return true
  return Boolean(user && route.roles.includes(user.rol))
}

export function getDefaultPathForUser(user) {
  return user?.rol === 'cocina' ? '/cocina' : '/salon'
}
