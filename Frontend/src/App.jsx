import { Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { RestaurantProvider } from './context/RestaurantContext'
import useRestaurant from './hooks/useRestaurant'
import MainLayout from './layouts/MainLayout'
import {
  ENABLED_ROUTES,
  LoginPage,
  canUserAccessRoute,
  getDefaultPathForUser,
} from './routes/routesMap'

function FullScreenLoader({ text = 'Cargando...' }) {
  return (
    <div className="grid min-h-screen place-items-center bg-zinc-50">
      <div className="flex items-center gap-2.5 text-xs font-medium text-zinc-500">
        <span className="size-4 animate-spin rounded-full border-2 border-zinc-200 border-t-zinc-900" />
        <span>{text}</span>
      </div>
    </div>
  )
}

function RequireAuth({ children }) {
  const { user, checkingAuth } = useRestaurant()

  if (checkingAuth) {
    return <FullScreenLoader />
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return children
}

function RequireRole({ route, children }) {
  const { user } = useRestaurant()
  if (!canUserAccessRoute(user, route)) {
    return <Navigate to={getDefaultPathForUser(user)} replace />
  }
  return children
}

function GuestOnly({ children }) {
  const { user, checkingAuth } = useRestaurant()

  if (checkingAuth) {
    return <FullScreenLoader />
  }

  if (user) {
    return <Navigate to={getDefaultPathForUser(user)} replace />
  }

  return children
}

function DefaultRedirect() {
  const { user } = useRestaurant()
  return <Navigate to={getDefaultPathForUser(user)} replace />
}

function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <GuestOnly>
            <Suspense fallback={<FullScreenLoader text="Cargando acceso..." />}>
              <LoginPage />
            </Suspense>
          </GuestOnly>
        }
      />

      <Route
        element={
          <RequireAuth>
            <MainLayout />
          </RequireAuth>
        }
      >
        <Route index element={<DefaultRedirect />} />
        {ENABLED_ROUTES.map((route) => {
          const RouteComponent = route.component
          return (
            <Route
              key={route.key}
              path={route.path}
              element={
                <RequireRole route={route}>
                  <RouteComponent />
                </RequireRole>
              }
            />
          )
        })}
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <RestaurantProvider>
        <AppRoutes />
      </RestaurantProvider>
    </BrowserRouter>
  )
}
