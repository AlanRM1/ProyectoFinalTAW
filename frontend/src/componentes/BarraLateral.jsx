import { useState } from 'react'
import { Activity, Archive, BarChart3, BookOpen, Boxes, ChevronDown, CircleDollarSign, ClipboardList, CreditCard, FileClock, LayoutDashboard, LogOut, Menu, Package, PanelLeftClose, Printer, Settings2, ShoppingBag, ShoppingCart, Users, X } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'

const enlaces = [
  { titulo: 'Resumen', ruta: '/', icono: LayoutDashboard },
  { titulo: 'Ventas', ruta: '/ventas', icono: ShoppingCart },
  { titulo: 'Productos', ruta: '/productos', icono: Package },
  { titulo: 'Inventario', ruta: '/inventario', icono: Boxes },
  { titulo: 'Personas', ruta: '/personas', icono: Users },
  { titulo: 'Servicios', ruta: '/servicios', icono: Printer },
  { titulo: 'Compras', ruta: '/compras', icono: ShoppingBag, admin: true },
  { titulo: 'Finanzas', ruta: '/finanzas', icono: CircleDollarSign, admin: true },
  { titulo: 'Reportes', ruta: '/reportes', icono: BarChart3, admin: true },
  { titulo: 'Usuarios', ruta: '/usuarios', icono: ClipboardList, admin: true },
  { titulo: 'Accesos', ruta: '/accesos', icono: FileClock, admin: true },
]

export function BarraLateral({ usuario, onSalir }) {
  const [abierto, setAbierto] = useState(false)
  const admin = usuario.rol === 'ADMIN'
  const visibles = enlaces.filter((enlace) => !enlace.admin || admin)
  return (
    <>
      <button className="menu-movil" type="button" onClick={() => setAbierto(true)} aria-label="Abrir menú"><Menu /></button>
      <div className={`lateral-fondo ${abierto ? 'visible' : ''}`} onClick={() => setAbierto(false)} />
      <aside className={`barra-lateral ${abierto ? 'barra-abierta' : ''}`}>
        <div className="marca">
          <div className="marca-icono"><BookOpen size={19} /></div>
          <div className="marca-texto"><strong>Papel<span>&</span>Tinta</strong><small>GESTIÓN DE PAPELERÍA</small></div>
          <button type="button" className="cerrar-menu-movil" onClick={() => setAbierto(false)} aria-label="Cerrar menú"><X size={18} /></button>
        </div>
        <div className="tienda-actual"><span className="tienda-icono"><Archive size={16} /></span><span><strong>Mi papelería</strong><small>Sucursal principal</small></span><ChevronDown size={15} /></div>
        <p className="nav-etiqueta">MENÚ PRINCIPAL</p>
        <nav className="navegacion">
          {visibles.map(({ titulo, ruta, icono: Icono }) => (
            <NavLink key={ruta} to={ruta} end={ruta === '/'} onClick={() => setAbierto(false)} className={({ isActive }) => `nav-enlace ${isActive ? 'nav-activo' : ''}`}>
              <Icono size={18} strokeWidth={1.8} /><span>{titulo}</span>{ruta === '/productos' && <span className="nav-punto" />}
            </NavLink>
          ))}
        </nav>
        <div className="lateral-pie">
          <div className="estado-sistema"><span className="punto-conexion" /><span>Servicio conectado</span><Activity size={15} /></div>
          <Link className="perfil-usuario" to="/cuenta" onClick={() => setAbierto(false)}>
            <span className="avatar">{(usuario.nombre || usuario.email).slice(0, 1).toUpperCase()}</span>
            <span className="perfil-datos"><strong>{usuario.nombre || usuario.email}</strong><small>{admin ? 'Administración' : 'Ventas'}</small></span>
            <Settings2 size={17} />
          </Link>
          <button type="button" className="salir-enlace" onClick={onSalir}><LogOut size={16} /> Cerrar sesión</button>
        </div>
        <PanelLeftClose className="lateral-decoracion" size={17} />
        <CreditCard className="sr-only" />
      </aside>
    </>
  )
}
