import { useMemo, useState } from 'react'
import { ArchiveRestore, Layers3, Package, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { api, moneda, parametros } from '../servicios/api.js'
import { useListaApi } from '../hooks/useListaApi.js'
import { Boton, CabeceraPagina, Campo, CampoSeleccion, Cargando, ErrorLista, Estado, FiltroBusqueda, Mensaje, Modal, Paginacion, Panel, Tabla } from '../componentes/ComponentesUI.jsx'

const paginaTamano = 20
const productoVacio = { codigo: '', nombre: '', descripcion: '', categoriaId: '', costoCompra: '', precioVenta: '', stockInicial: '0', stockMinimo: '5' }

export function Productos({ usuario }) {
  const admin = usuario.rol === 'ADMIN'
  const [buscar, setBuscar] = useState('')
  const [pagina, setPagina] = useState(1)
  const [verEliminados, setVerEliminados] = useState(false)
  const [modalProducto, setModalProducto] = useState(null)
  const [modalCategoria, setModalCategoria] = useState(null)
  const [categoriaNombre, setCategoriaNombre] = useState('')
  const [errorAccion, setErrorAccion] = useState('')
  const [cargandoAccion, setCargandoAccion] = useState(false)
  const [toast, setToast] = useState('')
  const rutaProductos = `/productos?${parametros({ page: pagina, limit: paginaTamano, q: buscar, eliminados: verEliminados || undefined })}`
  const productos = useListaApi(rutaProductos)
  const categorias = useListaApi(`/categorias?${parametros({ page: 1, limit: 100 })}`)
  const listaCategorias = useMemo(() => categorias.data.filter((categoria) => !categoria.deletedAt), [categorias.data])

  function abrirProducto(producto) {
    setErrorAccion('')
    setModalProducto(producto ? { ...productoVacio, ...producto, categoriaId: String(producto.categoria?.id ?? '') } : { ...productoVacio })
  }

  async function guardarProducto(evento) {
    evento.preventDefault()
    setErrorAccion('')
    const editar = Boolean(modalProducto.id)
    const body = {
      codigo: modalProducto.codigo,
      nombre: modalProducto.nombre,
      descripcion: modalProducto.descripcion || undefined,
      categoriaId: Number(modalProducto.categoriaId),
      costoCompra: Number(modalProducto.costoCompra),
      precioVenta: Number(modalProducto.precioVenta),
      stockMinimo: Number(modalProducto.stockMinimo),
      ...(!editar ? { stockInicial: Number(modalProducto.stockInicial || 0) } : {}),
    }
    setCargandoAccion(true)
    try {
      await api(editar ? `/productos/${modalProducto.id}` : '/productos', { method: editar ? 'PATCH' : 'POST', body })
      setModalProducto(null)
      productos.recargar()
      setToast(editar ? 'Producto actualizado.' : 'Producto creado.')
    } catch (fallo) { setErrorAccion(fallo.message) } finally { setCargandoAccion(false) }
  }

  async function guardarCategoria(evento) {
    evento.preventDefault()
    setErrorAccion('')
    setCargandoAccion(true)
    try {
      await api(modalCategoria?.id ? `/categorias/${modalCategoria.id}` : '/categorias', {
        method: modalCategoria?.id ? 'PATCH' : 'POST',
        body: { nombre: categoriaNombre },
      })
      setModalCategoria(null)
      setCategoriaNombre('')
      categorias.recargar()
      setToast('Categoría guardada.')
    } catch (fallo) { setErrorAccion(fallo.message) } finally { setCargandoAccion(false) }
  }

  async function cambiarCategoria(categoria) {
    const accion = categoria.deletedAt ? 'restaurar' : 'eliminar'
    if (!window.confirm(`${accion === 'eliminar' ? '¿Eliminar' : '¿Restaurar'} la categoría "${categoria.nombre}"?`)) return
    try {
      await api(`/categorias/${categoria.id}${accion === 'eliminar' ? '' : '/restaurar'}`, { method: accion === 'eliminar' ? 'DELETE' : 'POST', ...(accion === 'restaurar' ? { body: {} } : {}) })
      categorias.recargar()
      productos.recargar()
      setToast(accion === 'eliminar' ? 'Categoría eliminada.' : 'Categoría restaurada.')
    } catch (fallo) { setErrorAccion(fallo.message) }
  }

  async function cambiarProducto(producto) {
    const accion = producto.deletedAt ? 'restaurar' : 'eliminar'
    if (!window.confirm(`${accion === 'eliminar' ? '¿Eliminar' : '¿Restaurar'} el producto "${producto.nombre}"?`)) return
    try {
      await api(`/productos/${producto.id}${accion === 'eliminar' ? '' : '/restaurar'}`, { method: accion === 'eliminar' ? 'DELETE' : 'POST', ...(accion === 'restaurar' ? { body: {} } : {}) })
      productos.recargar()
      setToast(accion === 'eliminar' ? 'Producto eliminado.' : 'Producto restaurado.')
    } catch (fallo) { setErrorAccion(fallo.message) }
  }

  const columnas = [
    { clave: 'producto', titulo: 'Producto', render: (p) => <span className="celda-producto"><span className="miniatura-producto"><Package size={18} /></span><span><strong>{p.nombre}</strong><small>{p.codigo}</small></span></span> },
    { clave: 'categoria', titulo: 'Categoría', render: (p) => p.categoria?.nombre || '—' },
    { clave: 'costo', titulo: 'Costo', render: (p) => moneda(p.costoCompra) },
    { clave: 'precio', titulo: 'Precio de venta', render: (p) => <strong>{moneda(p.precioVenta)}</strong> },
    { clave: 'stock', titulo: 'Existencias', render: (p) => <Estado tipo={Number(p.stockActual) <= Number(p.stockMinimo) ? 'aviso' : 'correcto'}>{p.stockActual} uds.</Estado> },
    ...(admin ? [{ clave: 'acciones', titulo: '', render: (p) => <div className="acciones-tabla">{!p.deletedAt && <button className="boton-icono" title="Editar" onClick={() => abrirProducto(p)}><Pencil size={16} /></button>}<button className="boton-icono" title={p.deletedAt ? 'Restaurar' : 'Eliminar'} onClick={() => cambiarProducto(p)}>{p.deletedAt ? <RotateCcw size={16} /> : <Trash2 size={16} />}</button></div> }] : []),
  ]

  return (
    <div className="contenido-pagina">
      <CabeceraPagina etiqueta="CATÁLOGO" titulo="Productos" descripcion="Administra artículos, precios de venta y niveles de existencias." accion={admin && <Boton onClick={() => abrirProducto(null)}><Plus size={17} /> Nuevo producto</Boton>} />
      {toast && <Mensaje tipo="exito" onCerrar={() => setToast('')}>{toast}</Mensaje>}
      {errorAccion && <Mensaje>{errorAccion}</Mensaje>}
      <div className="barra-herramientas"><FiltroBusqueda valor={buscar} alCambiar={(v) => { setBuscar(v); setPagina(1) }} placeholder="Buscar por nombre o código…" /><label className="control-check"><input type="checkbox" checked={verEliminados} onChange={(e) => { setVerEliminados(e.target.checked); setPagina(1) }} /> Ver eliminados</label>{admin && <Boton variante="secundario" onClick={() => setModalCategoria({})}><Layers3 size={16} /> Categorías</Boton>}<a className="boton boton-secundario" href="/inventario"><ArchiveRestore size={16} /> Movimientos</a></div>
      <Panel titulo="Catálogo de productos" descripcion="El stock se actualiza mediante ventas, compras y movimientos de inventario.">
        {productos.cargando ? <Cargando /> : productos.error ? <ErrorLista error={productos.error} reintentar={productos.recargar} /> : <><Tabla columnas={columnas} filas={productos.data} vacio={verEliminados ? 'No hay productos eliminados.' : 'No hay productos. Agrega el primer artículo al catálogo.'} /><Paginacion pagina={productos.page} totalPaginas={productos.totalPages} total={productos.total} onCambiar={setPagina} /></>}
      </Panel>
      {admin && modalProducto && <Modal titulo={modalProducto.id ? 'Editar producto' : 'Nuevo producto'} descripcion="Los cambios se guardan en el inventario del negocio." onCerrar={() => setModalProducto(null)} ancho="modal-ancho">
        <form className="formulario formulario-rejilla" onSubmit={guardarProducto}>
          <Campo etiqueta="Código" value={modalProducto.codigo} onChange={(e) => setModalProducto({ ...modalProducto, codigo: e.target.value.toUpperCase() })} maxLength={30} pattern="[A-Za-z0-9._-]+" required />
          <Campo etiqueta="Nombre del producto" value={modalProducto.nombre} onChange={(e) => setModalProducto({ ...modalProducto, nombre: e.target.value })} minLength={2} maxLength={120} required />
          <CampoSeleccion etiqueta="Categoría" value={modalProducto.categoriaId} onChange={(e) => setModalProducto({ ...modalProducto, categoriaId: e.target.value })} opciones={[{ valor: '', etiqueta: 'Selecciona una categoría' }, ...listaCategorias.map((c) => ({ valor: c.id, etiqueta: c.nombre }))]} required />
          <Campo etiqueta="Costo de adquisición (Bs)" type="number" step="0.01" min="0" value={modalProducto.costoCompra} onChange={(e) => setModalProducto({ ...modalProducto, costoCompra: e.target.value })} required />
          <Campo etiqueta="Precio de venta (Bs)" type="number" step="0.01" min="0" value={modalProducto.precioVenta} onChange={(e) => setModalProducto({ ...modalProducto, precioVenta: e.target.value })} required />
          {!modalProducto.id && <Campo etiqueta="Stock inicial" type="number" min="0" step="1" value={modalProducto.stockInicial} onChange={(e) => setModalProducto({ ...modalProducto, stockInicial: e.target.value })} />}
          <Campo etiqueta="Alerta de stock mínimo" type="number" min="0" step="1" value={modalProducto.stockMinimo} onChange={(e) => setModalProducto({ ...modalProducto, stockMinimo: e.target.value })} required />
          <label className="campo campo-completo"><span>Descripción (opcional)</span><textarea rows="3" maxLength="300" value={modalProducto.descripcion || ''} onChange={(e) => setModalProducto({ ...modalProducto, descripcion: e.target.value })} /></label>
          <Mensaje>{errorAccion}</Mensaje><div className="modal-acciones"><Boton variante="secundario" type="button" onClick={() => setModalProducto(null)}>Cancelar</Boton><Boton type="submit" disabled={cargandoAccion}>{cargandoAccion ? 'Guardando…' : 'Guardar producto'}</Boton></div>
        </form>
      </Modal>}
      {admin && modalCategoria && <Modal titulo={modalCategoria.id ? 'Editar categoría' : 'Categorías'} descripcion="Organiza los productos en grupos fáciles de encontrar." onCerrar={() => { setModalCategoria(null); setErrorAccion('') }}>
        <form onSubmit={guardarCategoria} className="formulario categoria-forma"><Campo etiqueta={modalCategoria.id ? 'Nombre actualizado' : 'Nueva categoría'} value={categoriaNombre} onChange={(e) => setCategoriaNombre(e.target.value)} minLength={2} maxLength={80} required placeholder="Ej. Útiles escolares" /><Boton type="submit" disabled={cargandoAccion}><Plus size={16} /> Guardar</Boton></form>
        <Mensaje>{errorAccion}</Mensaje>
        <div className="lista-categorias">{categorias.data.map((c) => <div className="categoria-fila" key={c.id}><span>{c.nombre}{c.deletedAt && <small> · eliminada</small>}</span><div><button className="boton-icono" title="Editar" disabled={Boolean(c.deletedAt)} onClick={() => { setCategoriaNombre(c.nombre); setModalCategoria({ id: c.id }) }}><Pencil size={15} /></button><button className="boton-icono" title={c.deletedAt ? 'Restaurar' : 'Eliminar'} onClick={() => cambiarCategoria(c)}>{c.deletedAt ? <RotateCcw size={15} /> : <Trash2 size={15} />}</button></div></div>)}</div>
      </Modal>}
    </div>
  )
}
