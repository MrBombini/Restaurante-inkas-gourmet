import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { IconArrowRight, IconUtensils } from './Icons'
import useFetch from '../hooks/useFetch'
import useRestaurant from '../hooks/useRestaurant'
import { getDefaultPathForUser } from '../routes/routesMap'

export default function LoginView() {
  const navigate = useNavigate()
  const { loginSuccess } = useRestaurant()

  const [identificador, setIdentificador] = useState('')
  const [password, setPassword] = useState('')

  const {
    loading,
    error,
    execute: executeLogin,
  } = useFetch('/auth/login', 'POST', null, false)

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      const result = await executeLogin({
        body: {
          identificador: identificador.trim(),
          password,
        },
      })
      loginSuccess(result)
      navigate(getDefaultPathForUser(result.user), { replace: true })
    } catch {
      // error state is managed by useFetch
    }
  }

  return (
    <div className="relative grid min-h-screen place-items-center bg-zinc-50 bg-[radial-gradient(#e4e4e7_1px,transparent_1px)] [background-size:20px_20px] p-6">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-200/90 bg-white p-7 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.07)] sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-zinc-950 text-white shadow-xs">
            <IconUtensils className="size-4.5" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-zinc-950">
              Sistema Restaurante
            </h1>
            <p className="text-xs text-zinc-500">
              Control de salón, comandas y cocina
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/80 px-3.5 py-2.5 text-xs font-medium text-rose-800">
            <span className="size-1.5 shrink-0 rounded-full bg-rose-500" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="identificador"
              className="mb-1.5 block text-xs font-medium text-zinc-700"
            >
              DNI o correo electrónico
            </label>
            <input
              id="identificador"
              type="text"
              autoComplete="username"
              placeholder="Ingresa tu DNI o correo"
              value={identificador}
              onChange={(e) => setIdentificador(e.target.value)}
              required
              className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/40 px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 transition-all focus:border-zinc-900 focus:bg-white focus:ring-3 focus:ring-zinc-900/5 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs font-medium text-zinc-700"
            >
              Contraseña
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/40 px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 transition-all focus:border-zinc-900 focus:bg-white focus:ring-3 focus:ring-zinc-900/5 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-1 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white shadow-xs transition-all hover:bg-zinc-800 disabled:opacity-50"
          >
            <span>{loading ? 'Verificando acceso...' : 'Iniciar sesión'}</span>
            {!loading && <IconArrowRight className="size-3.5" />}
          </button>
        </form>
      </div>
    </div>
  )
}
