const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/+$/, '')

export class ErrorApi extends Error {
  constructor(mensaje, estado = 0, detalles = []) {
    super(mensaje)
    this.name = 'ErrorApi'
    this.estado = estado
    this.detalles = detalles
  }
}

export async function api(ruta, opciones = {}) {
  const { token = sessionStorage.getItem('papeleria_token'), ...config } = opciones
  const cabeceras = new Headers(config.headers || {})
  if (token) cabeceras.set('Authorization', `Bearer ${token}`)

  let cuerpo = config.body
  if (cuerpo !== undefined && !(cuerpo instanceof FormData) && typeof cuerpo !== 'string') {
    cabeceras.set('Content-Type', 'application/json')
    cuerpo = JSON.stringify(cuerpo)
  }

  let respuesta
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, { ...config, headers: cabeceras, body: cuerpo })
  } catch {
    throw new ErrorApi(`No se pudo conectar con la API (${API_URL}). Comprueba que el backend esté activo.`)
  }

  const tipo = respuesta.headers.get('content-type') || ''
  const datos = tipo.includes('application/json')
    ? await respuesta.json()
    : tipo.includes('application/pdf')
      ? await respuesta.blob()
      : await respuesta.text()

  if (!respuesta.ok) {
    const mensaje = typeof datos === 'object' && datos
      ? (Array.isArray(datos.message) ? datos.message.join('. ') : datos.message)
      : ''
    throw new ErrorApi(mensaje || `La solicitud falló (HTTP ${respuesta.status}).`, respuesta.status, datos)
  }

  return datos
}

export function parametros({ page = 1, limit = 20, q, ...otros } = {}) {
  const busqueda = new URLSearchParams({ page: String(page), limit: String(limit) })
  if (q) busqueda.set('q', q)
  Object.entries(otros).forEach(([clave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== '') busqueda.set(clave, String(valor))
  })
  return busqueda.toString()
}

export function moneda(valor) {
  return new Intl.NumberFormat('es-BO', { style: 'currency', currency: 'BOB' }).format(Number(valor) || 0)
}

export function fechaHora(valor) {
  if (!valor) return '—'
  return new Intl.DateTimeFormat('es-BO', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(valor))
}

export function fechaHoy() {
  const ahora = new Date()
  const ajuste = new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60000)
  return ajuste.toISOString().slice(0, 10)
}

export function evaluarFortaleza(clave) {
  const tipos = [
    /[a-z]/.test(clave),
    /[A-Z]/.test(clave),
    /\d/.test(clave),
    /[^A-Za-z0-9]/.test(clave),
  ].filter(Boolean).length
  const puntaje = tipos + (clave.length >= 8 ? 1 : 0) + (clave.length >= 12 ? 1 : 0)
  const comunes = ['12345678', '123456789', '1234567890', 'password', 'contrasena', 'contraseña', 'qwertyui', 'qwerty123', 'abc12345', 'admin123', 'papeleria', '11111111']
  if (clave.length < 8 || comunes.includes(clave.toLowerCase()) || /^(.)\1+$/.test(clave) || puntaje <= 3) return 'DEBIL'
  return puntaje <= 5 ? 'INTERMEDIA' : 'FUERTE'
}

export const urlApi = API_URL
export const captchaHabilitado = import.meta.env.VITE_RECAPTCHA_ENABLED === 'true'
export const captchaSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY || ''
