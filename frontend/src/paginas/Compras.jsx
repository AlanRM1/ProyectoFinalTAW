import { useState } from 'react'
import { Plus, ShoppingBag, Truck } from 'lucide-react'
import { api, fechaHora, moneda, parametros } from '../servicios/api.js'
import { useListaApi } from '../hooks/useListaApi.js'
import { Boton, CabeceraPagina, Campo, CampoSeleccion, Cargando, ErrorLista, FiltroBusqueda, Mensaje, Panel, Tabla } from '../componentes/ComponentesUI.jsx'

export function Compras() {
  const [proveedor, setProveedor] = useState('')
  const [formulario, setFormulario] = useState({ proveedor: '', productoId: '', cantidad: '1', costoUnitario: '' })
  const [errorAccion, setErrorAccion] = useState('')
  const [exito, setExito] = useState('')
  const productos = useListaApi(`/productos?${parametros({ page: 1, limit: 100 })}`)
  const compras = useListaApi(`/compras?${parametros({ page: 1, limit: 20, proveedor: proveedor || undefined })}`)

  async function registrar(evento) {
    evento.preventDefault()
    setErrorAccion('')
    try {
      const resultado = await api('/compras', { method: 'POST', body: { proveedor: formulario.proveedor, items: [{ productoId: Number(formulario.productoId), cantidad: Number(formulario.cantidad), costoUnitario: Number(formulario.costoUnitario) }] } })
      setExito(`Compra #${resultado.id} registrada por ${moneda(resultado.total)}. El stock y el egreso fueron actualizados.`)
      setFormulario({ proveedor: '', productoId: '', cantidad: '1', costoUnitario: '' })
      compras.recargar()
      productos.recargar()
    } catch (fallo) { setErrorAccion(fallo.message) }
  }

  const columnas = [
    { clave: 'id', titulo: 'Compra', render: (c) => <strong>#{c.id}</strong> },
    { clave: 'fecha', titulo: 'Fecha', render: (c) => fechaHora(c.fecha) },
    { clave: 'proveedor', titulo: 'Proveedor' },
    { clave: 'productos', titulo: 'Artículos', render: (c) => c.detalles?.map((d) => `${d.nombre} × ${d.cantidad}`).join(', ') || '—' },
    { clave: 'total', titulo: 'Total', render: (c) => <strong>{moneda(c.total)}</strong> },
  ]

  return <div className="contenido-pagina">
    <CabeceraPagina etiqueta="REPOSICIÓN" titulo="Compras" descripcion="Registra adquisiciones de mercadería y consulta los movimientos de reposición." />
    {exito && <Mensaje tipo="exito" onCerrar={() => setExito('')}>{exito}</Mensaje>}
    <div className="rejilla-compra">
      <Panel titulo="Registrar compra" descripcion="La compra aumenta el stock y genera un egreso en finanzas.">
        <form className="formulario" onSubmit={registrar}>
          <Campo etiqueta="Proveedor" value={formulario.proveedor} onChange={(e) => setFormulario({ ...formulario, proveedor: e.target.value })} minLength={2} maxLength={150} required placeholder="Nombre del proveedor" />
          <CampoSeleccion etiqueta="Producto" value={formulario.productoId} onChange={(e) => setFormulario({ ...formulario, productoId: e.target.value })} opciones={[{ valor: '', etiqueta: 'Selecciona un producto' }, ...productos.data.map((p) => ({ valor: p.id, etiqueta: `${p.nombre} · stock ${p.stockActual}` }))]} required />
          <div className="campos-en-linea"><Campo etiqueta="Cantidad" type="number" min="1" max="100000" value={formulario.cantidad} onChange={(e) => setFormulario({ ...formulario, cantidad: e.target.value })} required /><Campo etiqueta="Costo unitario (Bs)" type="number" min="0" step="0.01" value={formulario.costoUnitario} onChange={(e) => setFormulario({ ...formulario, costoUnitario: e.target.value })} required /></div>
          <Mensaje>{errorAccion}</Mensaje><Boton type="submit"><Plus size={17} /> Registrar compra</Boton>
        </form>
      </Panel>
      <Panel titulo="Registro de abastecimiento" descripcion="Historial de compras que actualizan las existencias." className="panel-nota-compra"><span className="compra-icono"><Truck size={23} /></span><strong>Stock y finanzas conectados</strong><p>Cada compra conserva el costo de adquisición, registra una entrada en inventario y aparece como egreso en el libro financiero.</p><div className="compra-nota"><ShoppingBag size={16} /> Las compras no se eliminan: se mantienen para conservar el historial del negocio.</div></Panel>
    </div>
    <Panel titulo="Compras recientes" descripcion="Consulta las reposiciones registradas." accion={<FiltroBusqueda valor={proveedor} alCambiar={setProveedor} placeholder="Filtrar por proveedor…" />}>{compras.cargando ? <Cargando /> : compras.error ? <ErrorLista error={compras.error} reintentar={compras.recargar} /> : <Tabla columnas={columnas} filas={compras.data} vacio="Aún no se han registrado compras." />}</Panel>
  </div>
}
