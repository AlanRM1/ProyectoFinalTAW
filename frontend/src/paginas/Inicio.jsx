import { useEffect, useState } from 'react'
import { ArrowDownRight, ArrowRight, ArrowUpRight, Boxes, CircleDollarSign, Package, Printer, ShoppingCart, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api, fechaHora, moneda } from '../servicios/api.js'
import { CabeceraPagina, Cargando, ErrorLista, Estado, Panel } from '../componentes/ComponentesUI.jsx'

export function Inicio({ usuario }) {
  const admin = usuario.rol === 'ADMIN'
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    let vigente = true
    const tareas = [
      api('/productos/bajo-stock'),
      api('/ventas?page=1&limit=5'),
      api('/servicios?page=1&limit=5'),
      ...(admin ? [api('/reportes/dashboard')] : []),
    ]
    Promise.all(tareas).then(([stock, ventas, servicios, reporte]) => {
      if (vigente) setDatos({ stock, ventas, servicios, reporte })
    }).catch((fallo) => { if (vigente) setError(fallo.message) })
      .finally(() => { if (vigente) setCargando(false) })
    return () => { vigente = false }
  }, [admin])

  if (cargando) return <div className="contenido-pagina"><Cargando /></div>
  if (error) return <div className="contenido-pagina"><ErrorLista error={error} reintentar={() => window.location.reload()} /></div>

  const bajos = datos?.stock?.data || []
  const ventas = datos?.ventas?.data || []
  const servicios = datos?.servicios?.data || []
  const reporte = datos?.reporte
  const tarjetas = admin ? [
    { titulo: 'Ventas de hoy', valor: moneda(reporte?.ventasHoy?.total), detalle: `${reporte?.ventasHoy?.cantidad || 0} operaciones`, icono: ShoppingCart, color: 'naranja' },
    { titulo: 'Ingresos del mes', valor: moneda(reporte?.mes?.ingresos), detalle: 'Ventas y servicios', icono: CircleDollarSign, color: 'verde' },
    { titulo: 'Ganancia estimada', valor: moneda(reporte?.mes?.ganancia), detalle: 'Ingresos menos egresos', icono: ArrowUpRight, color: 'azul' },
    { titulo: 'Productos con stock bajo', valor: reporte?.productosBajoStock || 0, detalle: 'Revisa tus existencias', icono: TriangleAlert, color: 'ambar' },
  ] : [
    { titulo: 'Ventas realizadas', valor: datos?.ventas?.total || 0, detalle: 'Tus ventas recientes', icono: ShoppingCart, color: 'naranja' },
    { titulo: 'Servicios registrados', valor: datos?.servicios?.total || 0, detalle: 'Tus servicios recientes', icono: Printer, color: 'verde' },
    { titulo: 'Productos con stock bajo', valor: bajos.length, detalle: 'Avisos del inventario', icono: TriangleAlert, color: 'ambar' },
    { titulo: 'Productos disponibles', valor: 'Consultar', detalle: 'Abre el catálogo', icono: Package, color: 'azul' },
  ]

  return (
    <div className="contenido-pagina">
      <CabeceraPagina etiqueta="TU ESPACIO DE TRABAJO" titulo={`Buenos días, ${usuario.nombre?.split(' ')[0] || 'bienvenido'}.`} descripcion="Aquí tienes una vista rápida de la actividad de tu papelería." accion={<Link to="/ventas" className="boton boton-primario"><ShoppingCart size={17} /> Nueva venta</Link>} />
      <section className="tarjetas-resumen">
        {tarjetas.map(({ titulo, valor, detalle, icono: Icono, color }) => <article className="tarjeta-resumen" key={titulo}><div className="resumen-arriba"><span>{titulo}</span><span className={`resumen-icono ${color}`}><Icono size={19} /></span></div><strong>{valor}</strong><small>{detalle}</small></article>)}
      </section>
      {admin && reporte && <section className="bienvenida-banner"><div className="bienvenida-icono"><Boxes size={22} /></div><div><strong>El negocio, de un vistazo.</strong><p>El margen estimado de ventas este mes es <b>{moneda(reporte.mes.margenVentas)}</b>. Tienes <b>{bajos.length}</b> productos con existencias bajas.</p></div><Link to="/reportes" aria-label="Ver reportes"><ArrowRight size={19} /></Link></section>}
      <div className="rejilla-inicio">
        <Panel titulo="Actividad reciente" descripcion="Últimas operaciones registradas en el sistema." accion={<Link className="enlace-simple" to="/ventas">Ver ventas <ArrowRight size={15} /></Link>} className="panel-actividad">
          {[...ventas.map((x) => ({ ...x, tipo: 'venta' })), ...servicios.map((x) => ({ ...x, tipo: 'servicio' }))].sort((a, b) => new Date(b.fecha) - new Date(a.fecha)).slice(0, 6).length === 0
            ? <div className="estado-vacio"><ShoppingCart size={22} /><p>Aún no hay operaciones. Registra una venta o servicio para empezar.</p></div>
            : <div className="lista-actividad">{[...ventas.map((x) => ({ ...x, tipo: 'venta' })), ...servicios.map((x) => ({ ...x, tipo: 'servicio' }))].sort((a, b) => new Date(b.fecha) - new Date(a.fecha)).slice(0, 6).map((x) => <div className="actividad-fila" key={`${x.tipo}-${x.id}`}><span className={`actividad-icono ${x.tipo}`}>{x.tipo === 'venta' ? <ShoppingCart size={17} /> : <Printer size={17} />}</span><span className="actividad-detalle"><strong>{x.tipo === 'venta' ? `Venta #${x.id}` : x.tipoServicio?.nombre || 'Servicio'}</strong><small>{x.cliente?.nombre || x.descripcion || x.metodoPago} · {fechaHora(x.fecha)}</small></span><strong className="actividad-monto">{moneda(x.total)}</strong></div>)}</div>}
        </Panel>
        <Panel titulo="Alertas de inventario" descripcion="Productos que llegaron a su nivel mínimo." accion={<Link className="enlace-simple" to="/inventario">Ver inventario <ArrowRight size={15} /></Link>} className="panel-alertas">
          {bajos.length === 0 ? <div className="estado-vacio"><Package size={22} /><p>No hay productos con stock bajo.</p></div> : <div className="lista-alertas">{bajos.slice(0, 5).map((p) => <div className="alerta-fila" key={p.id}><span className="alerta-producto"><strong>{p.nombre}</strong><small>{p.codigo} · mínimo {p.stockMinimo}</small></span><Estado tipo={Number(p.stockActual) === 0 ? 'peligro' : 'aviso'}>{p.stockActual} uds.</Estado></div>)}</div>}
        </Panel>
      </div>
      <section className="atajos"><Link to="/productos"><Package size={18} /><span><strong>Catálogo</strong><small>Gestiona productos y categorías</small></span><ArrowUpRight size={16} /></Link><Link to="/servicios"><Printer size={18} /><span><strong>Servicios</strong><small>Impresiones y encargos</small></span><ArrowDownRight size={16} /></Link></section>
    </div>
  )
}
