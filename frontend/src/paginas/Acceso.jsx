import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, BookOpen, CheckCircle2, KeyRound, LockKeyhole, Mail, ShieldCheck } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api, captchaHabilitado, captchaSiteKey, evaluarFortaleza } from '../servicios/api.js'
import { Boton, Mensaje } from '../componentes/ComponentesUI.jsx'

const anioActual = new Date().getFullYear()

function Captcha({ onToken }) {
  const contenedor = useRef(null)
  const widget = useRef(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!captchaHabilitado || !captchaSiteKey) return undefined

    const renderizar = () => {
      if (!contenedor.current || !window.grecaptcha || widget.current !== null) return
      try {
        widget.current = window.grecaptcha.render(contenedor.current, {
          sitekey: captchaSiteKey,
          callback: onToken,
          'expired-callback': () => onToken(''),
          'error-callback': () => {
            onToken('')
            setError('No fue posible verificar el CAPTCHA.')
          },
        })
        setError('')
      } catch {
        setError('No se pudo mostrar reCAPTCHA. Verifica que la clave sea v2 Checkbox y esté autorizada para localhost.')
      }
    }

    if (window.grecaptcha?.render) {
      window.grecaptcha.ready(renderizar)
      return undefined
    }

    let script = document.querySelector('script[data-recaptcha]')
    if (!script) {
      script = document.createElement('script')
      script.src = 'https://www.google.com/recaptcha/api.js?render=explicit&hl=es'
      script.async = true
      script.defer = true
      script.dataset.recaptcha = 'true'
    }
    const alCargar = () => {
      script.dataset.recaptchaLoaded = 'true'
      if (window.grecaptcha) window.grecaptcha.ready(renderizar)
      else setError('Google reCAPTCHA no inicializó su API. Comprueba la conexión e inténtalo de nuevo.')
    }
    const alFallar = () => setError('No se pudo cargar reCAPTCHA. Comprueba la conexión e inténtalo de nuevo.')
    script.addEventListener('load', alCargar)
    script.addEventListener('error', alFallar)
    if (script.dataset.recaptchaLoaded === 'true') alCargar()
    else if (!script.isConnected) document.head.appendChild(script)
    return () => {
      script.removeEventListener('load', alCargar)
      script.removeEventListener('error', alFallar)
    }
  }, [onToken])

  if (!captchaHabilitado) return <p className="captcha-nota"><ShieldCheck size={15} /> Verificación CAPTCHA desactivada en este entorno.</p>
  if (!captchaSiteKey) return <div className="captcha-zona"><small className="texto-error">Configura VITE_RECAPTCHA_SITE_KEY para habilitar reCAPTCHA.</small></div>
  return <div className="captcha-zona"><div ref={contenedor} />{error && <small className="texto-error">{error}</small>}</div>
}

export function Acceso({ alIngresar }) {
  const navegar = useNavigate()
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [captcha, setCaptcha] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  async function enviar(evento) {
    evento.preventDefault()
    setError('')
    if (captchaHabilitado && !captcha) {
      setError('Completa la verificación CAPTCHA.')
      return
    }
    setCargando(true)
    try {
      const resultado = await api('/auth/login', {
        method: 'POST',
        token: '',
        body: { email: correo, password: clave, ...(captcha ? { captchaToken: captcha } : {}) },
      })
      alIngresar(resultado.accessToken, resultado.usuario)
      navegar('/')
    } catch (fallo) {
      setError(fallo.message)
      setCaptcha('')
      if (window.grecaptcha?.reset) window.grecaptcha.reset()
    } finally {
      setCargando(false)
    }
  }

  return (
    <main className="pagina-acceso">
      <section className="acceso-presentacion">
        <div className="marca marca-acceso"><div className="marca-icono"><BookOpen size={20} /></div><div className="marca-texto"><strong>Bingo</strong><small>GESTIÓN DE PAPELERÍA</small></div></div>
        <div className="acceso-hero">
          <span className="hero-etiqueta"><span className="punto-conexion" /> TU NEGOCIO, EN ORDEN</span>
          <h1>Todo lo que necesitas para <em>hacer crecer</em> tu papelería.</h1>
          <p>Ventas, inventario y servicios conectados en un solo lugar.</p>
        </div>
        <span className="acceso-copyright">BINGO · SISTEMA DE GESTIÓN</span>
      </section>
      <section className="acceso-formulario">
        <div className="acceso-form-inner">
          <div className="acceso-sello"><LockKeyhole size={20} /></div>
          <span className="sobretitulo">BIENVENIDO DE NUEVO</span>
          <h2>Iniciar sesión</h2>
          <p className="acceso-intro">Ingresa tus credenciales para acceder a tu espacio de trabajo.</p>
          <Mensaje>{error}</Mensaje>
          <form onSubmit={enviar} className="formulario">
            <label className="campo"><span>Correo electrónico</span><span className="campo-icono"><Mail size={17} /><input type="email" autoComplete="username" value={correo} onChange={(e) => setCorreo(e.target.value)} placeholder="nombre@bingo.local" required maxLength={120} /></span></label>
            <label className="campo"><span>Contraseña</span><span className="campo-icono"><KeyRound size={17} /><input type="password" autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} placeholder="Ingresa tu contraseña" required maxLength={64} /></span></label>
            <Captcha onToken={setCaptcha} />
            <Boton type="submit" disabled={cargando}>{cargando ? 'Verificando…' : 'Ingresar'} <span aria-hidden="true">→</span></Boton>
          </form>
          <Link className="enlace-olvido" to="/recuperar">¿Olvidaste tu contraseña?</Link>
          <div className="nota-seguridad"><ShieldCheck size={16} /><span>Acceso protegido · Tus permisos dependen de tu rol</span></div>
        </div>
        <footer className="acceso-pie"><span>© {anioActual} Bingo</span><span>Hecho para trabajar mejor.</span></footer>
      </section>
    </main>
  )
}

export function RecuperarClave() {
  const [correo, setCorreo] = useState('')
  const [captcha, setCaptcha] = useState('')
  const [error, setError] = useState('')
  const [exito, setExito] = useState(false)
  const [cargando, setCargando] = useState(false)
  async function enviar(evento) {
    evento.preventDefault()
    setError('')
    if (captchaHabilitado && !captcha) {
      setError('Completa la verificación CAPTCHA.')
      return
    }
    setCargando(true)
    try {
      await api('/auth/forgot-password', { method: 'POST', token: '', body: { email: correo, ...(captcha ? { captchaToken: captcha } : {}) } })
      setExito(true)
    } catch (fallo) {
      setError(fallo.message)
      setCaptcha('')
      if (window.grecaptcha?.reset) window.grecaptcha.reset()
    } finally {
      setCargando(false)
    }
  }
  return <main className="pagina-simple-acceso"><Link className="enlace-volver" to="/login"><ArrowLeft size={16} /> Volver al inicio de sesión</Link><section className="tarjeta-acceso-simple"><span className="acceso-sello"><Mail size={20} /></span><span className="sobretitulo">RECUPERACIÓN DE CUENTA</span><h1>¿Olvidaste tu contraseña?</h1><p>Te enviaremos instrucciones al correo asociado a tu cuenta, si existe.</p>{exito ? <div className="confirmacion"><CheckCircle2 size={21} /><span>Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.</span></div> : <form onSubmit={enviar} className="formulario"><label className="campo"><span>Correo electrónico</span><input type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} required maxLength={120} /></label><Captcha onToken={setCaptcha} /><Mensaje>{error}</Mensaje><Boton type="submit" disabled={cargando}>{cargando ? 'Enviando…' : 'Enviar instrucciones'}</Boton></form>}</section><footer className="acceso-pie acceso-simple-pie"><span>© {anioActual} Bingo</span><span>Hecho para trabajar mejor.</span></footer></main>
}

export function RestablecerClave() {
  const [busqueda] = useSearchParams()
  const token = busqueda.get('token') || ''
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [exito, setExito] = useState(false)
  const [cargando, setCargando] = useState(false)
  const fortaleza = evaluarFortaleza(clave)
  async function enviar(evento) {
    evento.preventDefault()
    setError('')
    setCargando(true)
    try {
      await api('/auth/reset-password', { method: 'POST', token: '', body: { token, nuevaPassword: clave } })
      setExito(true)
    } catch (fallo) {
      setError(fallo.message)
    } finally {
      setCargando(false)
    }
  }
  return <main className="pagina-simple-acceso"><Link className="enlace-volver" to="/login"><ArrowLeft size={16} /> Volver al inicio de sesión</Link><section className="tarjeta-acceso-simple"><span className="acceso-sello"><KeyRound size={20} /></span><span className="sobretitulo">NUEVA CONTRASEÑA</span><h1>Restablecer acceso</h1>{exito ? <div className="confirmacion"><CheckCircle2 size={21} /><span>Contraseña actualizada. Ya puedes iniciar sesión.</span></div> : !token ? <Mensaje>El enlace no incluye un token de recuperación válido.</Mensaje> : <form onSubmit={enviar} className="formulario"><label className="campo"><span>Nueva contraseña</span><input type="password" autoComplete="new-password" value={clave} onChange={(e) => setClave(e.target.value)} required minLength={8} maxLength={64} /></label><div className={`fortaleza fortaleza-${fortaleza.toLowerCase()}`}><span>Fortaleza: {fortaleza.toLowerCase()}</span><i /></div><small className="ayuda-formulario">Usa al menos 8 caracteres con mayúsculas, minúsculas, números y símbolos.</small><Mensaje>{error}</Mensaje><Boton type="submit" disabled={cargando || fortaleza === 'DEBIL'}>{cargando ? 'Guardando…' : 'Actualizar contraseña'}</Boton></form>}</section></main>
}
