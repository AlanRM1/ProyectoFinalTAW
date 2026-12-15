import { useState } from 'react'
import { ArrowDownToLine, Boxes, Plus, RefreshCw } from 'lucide-react'
import { api, fechaHora, parametros } from '../servicios/api.js'
import { useListaApi } from '../hooks/useListaApi.js'
import { Boton, CabeceraPagina, Campo, CampoSeleccion, Cargando, ErrorLista, Estado, Mensaje, Modal, Paginacion, Panel, Tabla } from '../componentes/ComponentesUI.jsx'

const tipos = ['ENTRADA', 'SALIDA', 'AJUSTE']

export function Inventario() {
  const [pagina, setPagina] = useState(1)
  const [movimiento, setMovimiento] = useState(null)
  const [errorAccion, setErrorAccion] = useState('')
  const [exito, setExito] = useState('')
  const productos = useListaApi(`/productos?${parametros({ page: 1, limit: 100 })}`)
  const lista = useListaApi(`/inventario/movimientos?${parametros({ page: pagina, limit: 20 })}`)

  async function registrar(evento) {
    evento.preventDefault()
    setErrorAccion('')
    try {
      await api('/inventario/movimientos', { method: 'POST', body: { ...movimiento, productoId: Number(movimiento.productoId), cantidad: Number(movimiento.cantidad) } })
      setMovimiento(null)
      lista.recargar()
      productos.recargar()
      setExito('Movimiento registrado y existencias actualizadas.')
    } catch (fallo) { setErrorAccion(fallo.message) }
  }

  const columnas = [
    { clave: 'fecha', titulo: 'Fecha', render: (m) => fechaHora(m.fecha) },
    { clave: 'producto', titulo: 'Producto', render: (m) => <span><strong>{m.producto?.nombre}</strong><small className="texto-secundario"> {m.producto?.codigo}</small></span> },
    { clave: 'tipo', titulo: 'Movimiento', render: (m) => <Estado tipo={m.tipo === 'ENTRADA' ? 'correcto' : m.tipo === 'SALIDA' ? 'aviso' : 'neutral'}>{m.tipo}</Estado> },
    { clave: 'cantidad', titulo: 'Unidades', render: (m) => <strong className={Number(m.cantidad) < 0 ? 'texto-error' : 'texto-verde'}>{Number(m.cantidad) > 0 ? '+' : ''}{m.cantidad}</strong> },
    { clave: 'motivo', titulo: 'Motivo' },
    { clave: 'usuario', titulo: 'Registrado por' },
  ]

  return <div className="contenido-pagina">
    <CabeceraPagina etiqueta="CONTROL DE EXISTENCIAS" titulo="Inventario" descripcion="Registra entradas, salidas y ajustes con un historial trazable." accion={<Boton onClick={() => { setErrorAccion(''); setMovimiento({ productoId: '', tipo: 'ENTRADA', cantidad: '', motivo: '' }) }}><Plus size={17} /> Nuevo movimiento</Boton>} />
    {exito && <Mensaje tipo="exito" onCerrar={() => setExito('')}>{exito}</Mensaje>}
    <section className="tarjetas-resumen tarjetas-resumen-dos"><article className="tarjeta-resumen"><div className="resumen-arriba"><span>Productos activos</span><span className="resumen-icono azul"><Boxes size={19} /></span></div><strong>{productos.total}</strong><small>Artículos en el catálogo</small></article><article className="tarjeta-resumen"><div className="resumen-arriba"><span>Movimientos registrados</span><span className="resumen-icono verde"><RefreshCw size={19} /></span></div><strong>{lista.total}</strong><small>Actividad de inventario</small></article></section>
    <Panel titulo="Historial de movimientos" descripcion="Las cantidades de salida se muestran en negativo.">{lista.cargando ? <Cargando /> : lista.error ? <ErrorLista error={lista.error} reintentar={lista.recargar} /> : <><Tabla columnas={columnas} filas={lista.data} vacio="Todavía no hay movimientos de inventario." /><Paginacion pagina={lista.page} totalPaginas={lista.totalPages} total={lista.total} onCambiar={setPagina} /></>}</Panel>
    {movimiento && <Modal titulo="Registrar movimiento" descripcion="La operación actualiza el stock y queda en el historial." onCerrar={() => setMovimiento(null)}>
      <form className="formulario" onSubmit={registrar}>
        <CampoSeleccion etiqueta="Producto" value={movimiento.productoId} onChange={(e) => setMovimiento({ ...movimiento, productoId: e.target.value })} opciones={[{ valor: '', etiqueta: 'Selecciona un producto' }, ...productos.data.map((p) => ({ valor: p.id, etiqueta: `${p.nombre} · stock ${p.stockActual}` }))]} required />
        <CampoSeleccion etiqueta="Tipo de movimiento" value={movimiento.tipo} onChange={(e) => setMovimiento({ ...movimiento, tipo: e.target.value })} opciones={tipos.map((tipo) => ({ valor: tipo, etiqueta: tipo === 'AJUSTE' ? 'Ajustar al stock contado' : tipo }))} />
        <Campo etiqueta={movimiento.tipo === 'AJUSTE' ? 'Stock real contado' : 'Cantidad de unidades'} type="number" min={movimiento.tipo === 'AJUSTE' ? '0' : '1'} step="1" value={movimiento.cantidad} onChange={(e) => setMovimiento({ ...movimiento, cantidad: e.target.value })} required />
        <Campo etiqueta="Motivo" value={movimiento.motivo} onChange={(e) => setMovimiento({ ...movimiento, motivo: e.target.value })} minLength={3} maxLength={200} required placeholder="Ej. Recepción de proveedor" />
        <Mensaje>{errorAccion}</Mensaje><div className="modal-acciones"><Boton variante="secundario" type="button" onClick={() => setMovimiento(null)}>Cancelar</Boton><Boton type="submit"><ArrowDownToLine size={16} /> Registrar</Boton></div>
      </form>
    </Modal>}
  </div>
}
