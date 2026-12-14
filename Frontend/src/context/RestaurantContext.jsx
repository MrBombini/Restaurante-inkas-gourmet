import { useCallback, useEffect, useMemo, useState } from 'react'
import useFetch from '../hooks/useFetch'
import { getStoredToken, setStoredToken } from '../services/api'
import { RestaurantContext } from './restaurantContextObject'

export function RestaurantProvider({ children }) {
  const [user, setUser] = useState(null)
  const [checkingAuth, setCheckingAuth] = useState(() => Boolean(getStoredToken()))
  const [feedback, setFeedback] = useState(null)

  const { execute: fetchMe } = useFetch('/auth/me', 'GET', null, false)
  const { execute: executeLogout } = useFetch('/auth/logout', 'POST', null, false)

  // Solo cargamos bootstrap ligero globalmente; las comandas se cargan con lazy + paginación en su ruta
  const {
    data: bootData,
    error: bootError,
    refetch: refetchBootstrap,
  } = useFetch(user ? '/bootstrap' : null, 'GET', null, Boolean(user))

  const mostrarMensaje = useCallback((type, text) => {
    setFeedback({ type, text })
  }, [])

  const limpiarMensaje = useCallback(() => {
    setFeedback(null)
  }, [])

  useEffect(() => {
    function onUnauthorized() {
      setUser(null)
      setCheckingAuth(false)
    }
    window.addEventListener('auth:unauthorized', onUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', onUnauthorized)
  }, [])

  useEffect(() => {
    const token = getStoredToken()
    if (!token) return

    fetchMe()
      .then((u) => {
        setUser(u)
      })
      .catch(() => {
        setStoredToken(null)
        setUser(null)
      })
      .finally(() => setCheckingAuth(false))
  }, [fetchMe])

  const loginSuccess = useCallback(({ token, user: loggedUser }) => {
    setStoredToken(token)
    setUser(loggedUser)
    setFeedback(null)
  }, [])

  const logout = useCallback(async () => {
    try {
      await executeLogout()
    } catch {
      // ignore network error on logout
    }
    setStoredToken(null)
    setUser(null)
  }, [executeLogout])

  const value = useMemo(
    () => ({
      user,
      checkingAuth,
      loginSuccess,
      logout,
      mesas: bootData?.mesas || [],
      categorias: bootData?.categorias || [],
      productos: bootData?.productos || [],
      mozos: bootData?.mozos || [],
      resumen: bootData?.resumen || null,
      bootError,
      refetchBootstrap,
      feedback,
      mostrarMensaje,
      limpiarMensaje,
    }),
    [
      user,
      checkingAuth,
      loginSuccess,
      logout,
      bootData,
      bootError,
      refetchBootstrap,
      feedback,
      mostrarMensaje,
      limpiarMensaje,
    ]
  )

  return (
    <RestaurantContext.Provider value={value}>
      {children}
    </RestaurantContext.Provider>
  )
}
