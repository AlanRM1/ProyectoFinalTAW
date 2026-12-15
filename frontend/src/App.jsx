import { useCallback, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { BarraLateral } from './componentes/BarraLateral.jsx'
import { Acceso, RecuperarClave, RestablecerClave } from './paginas/Acceso.jsx'
import { api } from './servicios/api.js'
import { Inicio } from './paginas/Inicio.jsx'
import { Productos } from './paginas/Productos.jsx'
import { Inventario } from './paginas/Inventario.jsx'
import { Personas } from './paginas/Personas.jsx'
import { Ventas } from './paginas/Ventas.jsx'
import { Servicios } from './paginas/Servicios.jsx'
import { Compras } from './paginas/Compras.jsx'
import { Finanzas } from './paginas/Finanzas.jsx'
import { Reportes } from './paginas/Reportes.jsx'
import { Usuarios } from './paginas/Usuarios.jsx'
import { Accesos } from './paginas/Accesos.jsx'
import { Cuenta } from './paginas/Cuenta.jsx'
import './App.css'

const anioActual = new Date().getFullYear()

function Protegido({ usuario, children }) {
  const ubicacion = useLocation()
  if (!usuario) return <Navigate to="/login" replace state={{ desde: ubicacion.pathname }} />
  return children || <Outlet />
}

function SoloAdmin({ usuario }) {
  if (usuario.rol !== 'ADMIN') return <Navigate to="/" replace />
  return <Outlet />
}

function Marco({ usuario, alSalir }) {
  const ubicacion = useLocation()
  return (
    <div className="aplicacion">
      <BarraLateral usuario={usuario} onSalir={alSalir} />
      <main className="contenido">
        {ubicacion.pathname === '/' && <div className="saludo-movil"><span className="sobretitulo">TU ESPACIO DE TRABAJO</span><h1>Buenos días, {usuario.nombre?.split(' ')[0] || 'bienvenido'}.</h1></div>}
        <Outlet />
        <footer className="pie-pagina"><span>© {anioActual} Papel&Tinta</span><span>Sistema de gestión para papelería</span></footer>
      </main>
    </div>
  )
}

function Aplicacion() {
  const [token, setToken] = useState(() => sessionStorage.getItem('papeleria_token'))
  const [usuario, setUsuario] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('papeleria_usuario') || 'null') } catch { return null }
  })
  const [verificando, setVerificando] = useState(Boolean(token))
  const navegar = useNavigate()

  useEffect(() => {
    if (!token) return undefined
    let vigente = true
    api('/auth/me', { token }).then((datos) => {
      if (vigente) {
        setUsuario(datos)
        sessionStorage.setItem('papeleria_usuario', JSON.stringify(datos))
      }
    }).catch(() => {
      if (vigente) {
        sessionStorage.removeItem('papeleria_token')
        sessionStorage.removeItem('papeleria_usuario')
        setToken(null)
        setUsuario(null)
      }
    }).finally(() => { if (vigente) setVerificando(false) })
    return () => { vigente = false }
  }, [token])

  const alIngresar = useCallback((nuevoToken, datosUsuario) => {
    sessionStorage.setItem('papeleria_token', nuevoToken)
    sessionStorage.setItem('papeleria_usuario', JSON.stringify(datosUsuario))
    setToken(nuevoToken)
    setUsuario(datosUsuario)
  }, [])

  async function alSalir() {
    try {
      await api('/auth/logout', { method: 'POST', body: {} })
    } catch (fallo) {
      window.alert(`No se pudo registrar el cierre de sesión en el servidor: ${fallo.message}`)
    } finally {
      sessionStorage.removeItem('papeleria_token')
      sessionStorage.removeItem('papeleria_usuario')
      setToken(null)
      setUsuario(null)
      navegar('/login')
    }
  }

  if (verificando) return <div className="pantalla-carga"><span className="marca-icono"><BookOpenIcon /></span><p>Comprobando sesión…</p></div>

  return (
    <Routes>
      <Route path="/login" element={usuario ? <Navigate to="/" replace /> : <Acceso alIngresar={alIngresar} />} />
      <Route path="/recuperar" element={<RecuperarClave />} />
      <Route path="/reset-password" element={<RestablecerClave />} />
      <Route element={<Protegido usuario={usuario}><Marco usuario={usuario} alSalir={alSalir} /></Protegido>}>
        <Route index element={<Inicio usuario={usuario} />} />
        <Route path="ventas" element={<Ventas usuario={usuario} />} />
        <Route path="productos" element={<Productos usuario={usuario} />} />
        <Route path="inventario" element={<Inventario />} />
        <Route path="personas" element={<Personas />} />
        <Route path="servicios" element={<Servicios usuario={usuario} />} />
        <Route element={<SoloAdmin usuario={usuario || { rol: '' }} />}>
          <Route path="compras" element={<Compras />} />
          <Route path="finanzas" element={<Finanzas />} />
          <Route path="reportes" element={<Reportes />} />
          <Route path="usuarios" element={<Usuarios />} />
          <Route path="accesos" element={<Accesos />} />
        </Route>
        <Route path="cuenta" element={<Cuenta usuario={usuario} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

function BookOpenIcon() {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M12 7v14m0-14C9 5 5 5 2 6v14c3-1 7-1 10 1m0-14c3-2 7-2 10-1v14c-3-1-7-1-10 1" /></svg>
}

export default function App() {
  return <BrowserRouter><Aplicacion /></BrowserRouter>
}
