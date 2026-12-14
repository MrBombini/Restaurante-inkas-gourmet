const PERU_TZ = 'America/Lima'

export function getHoyPeru() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: PERU_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())

  const year = parts.find((p) => p.type === 'year')?.value
  const month = parts.find((p) => p.type === 'month')?.value
  const day = parts.find((p) => p.type === 'day')?.value
  return `${year}-${month}-${day}`
}

export function desplazarFecha(yyyyMmDd, deltaDias) {
  if (!yyyyMmDd) return getHoyPeru()
  const [y, m, d] = yyyyMmDd.split('-').map(Number)
  const utcDate = new Date(Date.UTC(y, m - 1, d + deltaDias, 12, 0, 0))
  const year = utcDate.getUTCFullYear()
  const month = String(utcDate.getUTCMonth() + 1).padStart(2, '0')
  const day = String(utcDate.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function formatearDiaLargoPeru(yyyyMmDd) {
  if (!yyyyMmDd) return 'Todos los días registrados'
  const [y, m, d] = yyyyMmDd.split('-').map(Number)
  const dateObj = new Date(Date.UTC(y, m - 1, d, 17, 0, 0)) // 12:00 en Lima (UTC-5)
  const texto = new Intl.DateTimeFormat('es-PE', {
    timeZone: PERU_TZ,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(dateObj)
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export function formatearFechaCortaPeru(yyyyMmDd, fallbackIso) {
  if (yyyyMmDd && /^\d{4}-\d{2}-\d{2}$/.test(yyyyMmDd)) {
    const [y, m, d] = yyyyMmDd.split('-')
    return `${d}/${m}/${y}`
  }
  if (!fallbackIso) return '—'
  return new Intl.DateTimeFormat('es-PE', {
    timeZone: PERU_TZ,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(fallbackIso))
}

export function formatearHoraPeru(horaStr, fallbackIso) {
  if (horaStr && /^\d{2}:\d{2}/.test(horaStr)) {
    const [hh, mm] = horaStr.split(':').map(Number)
    const sufijo = hh >= 12 ? 'p. m.' : 'a. m.'
    const h12 = hh % 12 === 0 ? 12 : hh % 12
    return `${String(h12).padStart(2, '0')}:${String(mm).padStart(2, '0')} ${sufijo}`
  }
  if (!fallbackIso) return '—'
  return new Intl.DateTimeFormat('es-PE', {
    timeZone: PERU_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(fallbackIso))
}

export function getAhoraPeruTexto() {
  const ahora = new Date()
  const fecha = new Intl.DateTimeFormat('es-PE', {
    timeZone: PERU_TZ,
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(ahora)

  const hora = new Intl.DateTimeFormat('es-PE', {
    timeZone: PERU_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(ahora)

  return `${fecha.charAt(0).toUpperCase() + fecha.slice(1)} · ${hora}`
}
