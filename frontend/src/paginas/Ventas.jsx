import { useMemo, useState } from 'react'
import { FileText, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react'
import { api, fechaHora, moneda, parametros } from '../servicios/api.js'
import { useListaApi } from '../hooks/useListaApi.js'
import { Boton, CabeceraPagina, CampoSeleccion, Cargando, ErrorLista, Estado, Mensaje, Panel, Tabla } from '../componentes/ComponentesUI.jsx'

export function Ventas({ usuario }) {
  const [carrito, setCarrito] = useState([])
  const [productoId, setProductoId] = useState('')
  const [personaId, setPersonaId] = useState('')
  const [metodoPago, setMetodoPago] = useState('EFECTIVO')
  const [errorAccion, setErrorAccion] = useState('')
  const [exito, setExito] = useState('')
  const [cargando, setCargando] = useState(false)
  const productos = useListaApi(`/productos?${parametros({ page: 1, limit: 100 })}`)
  const personas = useListaApi(`/personas?${parametros({ page: 1, limit: 100 })}`)
  const ventas = useListaApi('/ventas?page=1&limit=20')
  const admin = usuario.rol === 'ADMIN'
  const total = useMemo(() => carrito.reduce((suma, item) => suma + Number(item.precioVenta) * item.cantidad, 0), [carrito])
  const personasActivas = personas.data.filter((persona) => !persona.deletedAt)

  function agregar() {
    const producto = productos.data.find((item) => item.id === Number(productoId))
    if (!producto) return
    const actual = carrito.find((item) => item.id === producto.id)
    if (Number(producto.stockActual) <= (actual?.cantidad || 0)) {
      setErrorAccion(`No hay más unidades disponibles de ${producto.nombre}.`)
      return
    }
    setCarrito((lista) => actual
      ? lista.map((item) => item.id === producto.id ? { ...item, cantidad: item.cantidad + 1 } : item)
      : [...lista, { ...producto, cantidad: 1 }])
    setProductoId('')
    setErrorAccion('')
  }

  function cambiarCantidad(id, delta) {
    setCarrito((lista) => lista.map((item) => item.id === id ? { ...item, cantidad: item.cantidad + delta } : item).filter((item) => item.cantidad > 0))
  }

  async function registrar(evento) {
    evento.preventDefault()
    if (!carrito.length) { setErrorAccion('Agrega al menos un producto a la venta.'); return }
    setErrorAccion('')
    setCargando(true)
    try {
      const resultado = await api('/ventas', { method: 'POST', body: { ...(personaId ? { personaId: Number(personaId) } : {}), metodoPago, items: carrito.map((item) => ({ productoId: item.id, cantidad: item.cantidad })) } })
      setExito(`Venta #${resultado.id} registrada por ${moneda(resultado.total)}. El inventario se actualizó automáticamente.`)
      setCarrito([])
      setPersonaId('')
      ventas.recargar()
      productos.recargar()
    } catch (fallo) { setErrorAccion(fallo.message) } finally { setCargando(false) }
  }

  async function anular(venta) {
    if (!window.confirm(`¿Anular la venta #${venta.id}? Se repondrá el stock asociado.`)) return
    try {
      await api(`/ventas/${venta.id}/anular`, { method: 'PATCH' })
      setExito(`Venta #${venta.id} anulada y el inventario fue repuesto.`)
      ventas.recargar()
      productos.recargar()
    } catch (fallo) { setErrorAccion(fallo.message) }
  }

  async function comprobante(venta) {
    try {
      const archivo = await api(`/reportes/pdf/comprobante/${venta.id}`)
      const url = URL.createObjectURL(archivo)
      const enlace = document.createElement('a')
      enlace.href = url
      enlace.download = `comprobante-${venta.id}.pdf`
      enlace.click()
      URL.revokeObjectURL(url)
    } catch (fallo) { setErrorAccion(fallo.message) }
  }

  const columnas = [
    { clave: 'id', titulo: 'N°', render: (v) => <strong>#{v.id}</strong> },
    { clave: 'fecha', titulo: 'Fecha', render: (v) => fechaHora(v.fecha) },
    { clave: 'cliente', titulo: 'Cliente', render: (v) => v.cliente?.nombre || 'Cliente general' },
    { clave: 'metodoPago', titulo: 'Pago' },
    { clave: 'total', titulo: 'Total', render: (v) => <strong>{moneda(v.total)}</strong> },
    { clave: 'estado', titulo: 'Estado', render: (v) => <Estado tipo={v.estado === 'COMPLETADA' ? 'correcto' : 'peligro'}>{v.estado}</Estado> },
    { clave: 'acciones', titulo: '', render: (v) => <div className="acciones-tabla"><button type="button" className="boton-icono" title="Descargar comprobante PDF" onClick={() => comprobante(v)}><FileText size={16} /></button>{admin && v.estado === 'COMPLETADA' && <button type="button" className="boton-icono" title="Anular venta" onClick={() => anular(v)}><Trash2 size={16} /></button>}</div> },
  ]

  return <div className="contenido-pagina">
    <CabeceraPagina etiqueta="PUNTO DE VENTA" titulo="Ventas" descripcion="Crea ventas, calcula totales y consulta comprobantes." />
    {exito && <Mensaje tipo="exito" onCerrar={() => setExito('')}>{exito}</Mensaje>}
    {errorAccion && <Mensaje>{errorAccion}</Mensaje>}
    <div className="rejilla-venta">
      <Panel titulo="Nueva venta" descripcion="Selecciona productos y confirma el método de pago." className="panel-venta">
        <form className="formulario" onSubmit={registrar}>
          <div className="fila-venta-producto"><CampoSeleccion etiqueta="Agregar producto" value={productoId} onChange={(e) => setProductoId(e.target.value)} opciones={[{ valor: '', etiqueta: 'Selecciona un producto' }, ...productos.data.filter((p) => Number(p.stockActual) > 0).map((p) => ({ valor: p.id, etiqueta: `${p.nombre} · ${moneda(p.precioVenta)} · ${p.stockActual} disponibles` }))]} /><Boton type="button" variante="secundario" disabled={!productoId} onClick={agregar}><Plus size={16} /> Añadir</Boton></div>
          <CampoSeleccion etiqueta="Cliente (opcional)" value={personaId} onChange={(e) => setPersonaId(e.target.value)} opciones={[{ valor: '', etiqueta: 'Cliente general' }, ...personasActivas.map((p) => ({ valor: p.id, etiqueta: `${p.nombreRazonSocial} · ${p.numeroDocumento}` }))]} />
          <CampoSeleccion etiqueta="Método de pago" value={metodoPago} onChange={(e) => setMetodoPago(e.target.value)} opciones={[{ valor: 'EFECTIVO', etiqueta: 'Efectivo' }, { valor: 'QR', etiqueta: 'QR' }, { valor: 'TRANSFERENCIA', etiqueta: 'Transferencia' }]} />
          {carrito.length ? <div className="carrito-lista">{carrito.map((item) => <div className="carrito-fila" key={item.id}><span className="carrito-datos"><strong>{item.nombre}</strong><small>{moneda(item.precioVenta)} por unidad</small></span><div className="cantidad-control"><button type="button" className="boton-icono" onClick={() => cambiarCantidad(item.id, -1)} aria-label="Quitar unidad"><Minus size={15} /></button><strong>{item.cantidad}</strong><button type="button" className="boton-icono" disabled={item.cantidad >= Number(item.stockActual)} onClick={() => cambiarCantidad(item.id, 1)} aria-label="Agregar unidad"><Plus size={15} /></button></div><strong>{moneda(Number(item.precioVenta) * item.cantidad)}</strong></div>)}</div> : <div className="carrito-vacio"><ShoppingCart size={21} /><span>El carrito está vacío. Agrega un producto para iniciar.</span></div>}
          <div className="venta-total"><span>Total a pagar</span><strong>{moneda(total)}</strong></div>
          <Boton type="submit" className="boton-ancho" disabled={cargando || !carrito.length}><ShoppingCart size={17} /> {cargando ? 'Registrando…' : 'Confirmar venta'}</Boton>
        </form>
      </Panel>
      <Panel titulo="Tus operaciones" descripcion="Ventas recientes asociadas a tu cuenta." className="panel-ventas-recientes"><div className="venta-metrica"><span>Ventas registradas</span><strong>{ventas.total}</strong></div><div className="venta-metrica"><span>Rol</span><Estado tipo={admin ? 'aviso' : 'neutral'}>{admin ? 'Administrador' : 'Vendedor'}</Estado></div><p className="nota-panel">La venta descuenta el inventario y genera su ingreso automáticamente. El comprobante puede descargarse en PDF.</p></Panel>
    </div>
    <Panel titulo="Historial de ventas" descripcion={admin ? 'Ventas registradas por todo el equipo.' : 'Solo puedes consultar tus propias ventas.'}>{ventas.cargando ? <Cargando /> : ventas.error ? <ErrorLista error={ventas.error} reintentar={ventas.recargar} /> : <Tabla columnas={columnas} filas={ventas.data} vacio="Aún no se han registrado ventas." />}</Panel>
  </div>
}
