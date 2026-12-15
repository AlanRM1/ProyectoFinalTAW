import { useState } from 'react'
import { Pencil, Plus, Printer, RotateCcw, Trash2 } from 'lucide-react'
import { api, fechaHora, moneda, parametros } from '../servicios/api.js'
import { useListaApi } from '../hooks/useListaApi.js'
import { Boton, CabeceraPagina, Campo, CampoSeleccion, Cargando, ErrorLista, Mensaje, Modal, Panel, Tabla } from '../componentes/ComponentesUI.jsx'

export function Servicios({ usuario }) {
  const [buscar, setBuscar] = useState('')
  const [tipoServicio, setTipoServicio] = useState(null)
  const [servicio, setServicio] = useState({ tipoServicioId: '', cantidad: '1', metodoPago: 'EFECTIVO', personaId: '', descripcion: '', precioUnitario: '' })
  const [errorAccion, setErrorAccion] = useState('')
  const [exito, setExito] = useState('')
  const [mostrarAnulados, setMostrarAnulados] = useState(false)
  const admin = usuario.rol === 'ADMIN'
  const tipos = useListaApi(`/tipos-servicio?${parametros({ page: 1, limit: 100, q: buscar })}`)
  const personas = useListaApi(`/personas?${parametros({ page: 1, limit: 100 })}`)
  const lista = useListaApi(`/servicios?${parametros({ page: 1, limit: 20, incluirAnulados: mostrarAnulados || undefined })}`)
  const personasActivas = personas.data.filter((persona) => !persona.deletedAt)
  const tiposActivos = tipos.data.filter((tipo) => !tipo.deletedAt)

  async function registrar(evento) {
    evento.preventDefault()
    setErrorAccion('')
    try {
      const body = {
        tipoServicioId: Number(servicio.tipoServicioId),
        cantidad: Number(servicio.cantidad),
        metodoPago: servicio.metodoPago,
        ...(servicio.personaId ? { personaId: Number(servicio.personaId) } : {}),
        ...(servicio.descripcion ? { descripcion: servicio.descripcion } : {}),
        ...(servicio.precioUnitario ? { precioUnitario: Number(servicio.precioUnitario) } : {}),
      }
      await api('/servicios', { method: 'POST', body })
      lista.recargar()
      setServicio({ tipoServicioId: '', cantidad: '1', metodoPago: 'EFECTIVO', personaId: '', descripcion: '', precioUnitario: '' })
      setExito('Servicio registrado; el ingreso se añadió a finanzas.')
    } catch (fallo) { setErrorAccion(fallo.message) }
  }

  async function guardarTipo(evento) {
    evento.preventDefault()
    setErrorAccion('')
    try {
      await api(tipoServicio.id ? `/tipos-servicio/${tipoServicio.id}` : '/tipos-servicio', {
        method: tipoServicio.id ? 'PATCH' : 'POST',
        body: { nombre: tipoServicio.nombre, precioBase: Number(tipoServicio.precioBase) },
      })
      setTipoServicio(null)
      tipos.recargar()
      setExito('Tipo de servicio guardado.')
    } catch (fallo) { setErrorAccion(fallo.message) }
  }

  async function cambiarTipo(tipo) {
    const restaurar = Boolean(tipo.deletedAt)
    if (!window.confirm(`${restaurar ? '¿Restaurar' : '¿Eliminar'} el tipo de servicio "${tipo.nombre}"?`)) return
    try {
      await api(`/tipos-servicio/${tipo.id}${restaurar ? '/restaurar' : ''}`, { method: restaurar ? 'POST' : 'DELETE', ...(restaurar ? { body: {} } : {}) })
      tipos.recargar()
      setExito(restaurar ? 'Tipo restaurado.' : 'Tipo eliminado.')
    } catch (fallo) { setErrorAccion(fallo.message) }
  }

  async function anular(registro) {
    if (!window.confirm(`¿Anular el servicio #${registro.id}?`)) return
    try {
      await api(`/servicios/${registro.id}/anular`, { method: 'PATCH' })
      lista.recargar()
      setExito('Servicio anulado y su ingreso financiero fue anulado.')
    } catch (fallo) { setErrorAccion(fallo.message) }
  }

  const columnas = [
    { clave: 'fecha', titulo: 'Fecha', render: (s) => fechaHora(s.fecha) },
    { clave: 'tipo', titulo: 'Servicio', render: (s) => <span><strong>{s.tipoServicio?.nombre}</strong><small>{s.descripcion || '—'}</small></span> },
    { clave: 'cantidad', titulo: 'Cantidad', render: (s) => s.cantidad },
    { clave: 'cliente', titulo: 'Cliente', render: (s) => s.cliente?.nombre || 'General' },
    { clave: 'metodoPago', titulo: 'Pago' },
    { clave: 'total', titulo: 'Total', render: (s) => <strong>{moneda(s.total)}</strong> },
    ...(admin ? [{ clave: 'acciones', titulo: '', render: (s) => !s.anulado && <button className="boton-icono" title="Anular servicio" onClick={() => anular(s)}><Trash2 size={16} /></button> }] : []),
  ]

  return <div className="contenido-pagina">
    <CabeceraPagina etiqueta="IMPRESIONES Y ENCARGOS" titulo="Servicios" descripcion="Registra impresiones, ampliaciones, documentos y otros trabajos." accion={admin && <Boton variante="secundario" onClick={() => { setErrorAccion(''); setTipoServicio({ nombre: '', precioBase: '' }) }}><Plus size={17} /> Tipos de servicio</Boton>} />
    {exito && <Mensaje tipo="exito" onCerrar={() => setExito('')}>{exito}</Mensaje>}
    {errorAccion && !tipoServicio && <Mensaje>{errorAccion}</Mensaje>}
    <div className="rejilla-servicios">
      <Panel titulo="Registrar servicio" descripcion="El ingreso se crea automáticamente al confirmar.">
        <form className="formulario" onSubmit={registrar}>
          <CampoSeleccion etiqueta="Tipo de servicio" value={servicio.tipoServicioId} onChange={(e) => setServicio({ ...servicio, tipoServicioId: e.target.value })} opciones={[{ valor: '', etiqueta: 'Selecciona un servicio' }, ...tiposActivos.map((t) => ({ valor: t.id, etiqueta: `${t.nombre} · ${moneda(t.precioBase)}` }))]} required />
          <div className="campos-en-linea"><Campo etiqueta="Cantidad" type="number" min="1" max="100000" value={servicio.cantidad} onChange={(e) => setServicio({ ...servicio, cantidad: e.target.value })} required /><Campo etiqueta="Precio unitario opcional (Bs)" type="number" min="0.01" step="0.01" value={servicio.precioUnitario} onChange={(e) => setServicio({ ...servicio, precioUnitario: e.target.value })} placeholder="Usar precio base" /></div>
          <CampoSeleccion etiqueta="Método de pago" value={servicio.metodoPago} onChange={(e) => setServicio({ ...servicio, metodoPago: e.target.value })} opciones={[{ valor: 'EFECTIVO', etiqueta: 'Efectivo' }, { valor: 'QR', etiqueta: 'QR' }, { valor: 'TRANSFERENCIA', etiqueta: 'Transferencia' }]} />
          <CampoSeleccion etiqueta="Cliente (opcional)" value={servicio.personaId} onChange={(e) => setServicio({ ...servicio, personaId: e.target.value })} opciones={[{ valor: '', etiqueta: 'Cliente general' }, ...personasActivas.map((p) => ({ valor: p.id, etiqueta: p.nombreRazonSocial }))]} />
          <Campo etiqueta="Descripción (opcional)" value={servicio.descripcion} onChange={(e) => setServicio({ ...servicio, descripcion: e.target.value })} maxLength={300} placeholder="Ej. 20 páginas, impresión doble faz" />
          <Mensaje>{errorAccion}</Mensaje><Boton type="submit"><Printer size={17} /> Registrar servicio</Boton>
        </form>
      </Panel>
      <Panel titulo="Precios de referencia" descripcion="Tarifas actuales del catálogo." className="panel-tipos-servicio">
        <label className="busqueda busqueda-tipos"><span className="sr-only">Buscar servicio</span><input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar tipos…" /></label>
        {tipos.cargando ? <Cargando /> : tipos.error ? <ErrorLista error={tipos.error} reintentar={tipos.recargar} /> : <div className="lista-categorias">{tipos.data.map((tipo) => <div className="categoria-fila" key={tipo.id}><span><strong>{tipo.nombre}</strong><small>{moneda(tipo.precioBase)} por unidad{tipo.deletedAt ? ' · eliminado' : ''}</small></span>{admin && <div><button className="boton-icono" title="Editar tipo" disabled={Boolean(tipo.deletedAt)} onClick={() => { setErrorAccion(''); setTipoServicio({ id: tipo.id, nombre: tipo.nombre, precioBase: tipo.precioBase }) }}><Pencil size={15} /></button><button className="boton-icono" title={tipo.deletedAt ? 'Restaurar' : 'Eliminar'} onClick={() => cambiarTipo(tipo)}>{tipo.deletedAt ? <RotateCcw size={15} /> : <Trash2 size={15} />}</button></div>}</div>)}</div>}
      </Panel>
    </div>
    <Panel titulo="Servicios recientes" descripcion={admin ? 'Servicios realizados por todo el equipo.' : 'Servicios registrados por tu cuenta.'}>{lista.cargando ? <Cargando /> : lista.error ? <ErrorLista error={lista.error} reintentar={lista.recargar} /> : <><label className="control-check control-anulados"><input type="checkbox" checked={mostrarAnulados} onChange={(e) => setMostrarAnulados(e.target.checked)} /> Incluir anulados</label><Tabla columnas={columnas} filas={lista.data} vacio="Aún no hay servicios registrados." /></>}</Panel>
    {tipoServicio && <Modal titulo={tipoServicio.id ? 'Editar tipo de servicio' : 'Nuevo tipo de servicio'} descripcion="El precio base se utiliza cuando no se especifica otra tarifa." onCerrar={() => setTipoServicio(null)}><form className="formulario" onSubmit={guardarTipo}><Campo etiqueta="Nombre del servicio" value={tipoServicio.nombre} onChange={(e) => setTipoServicio({ ...tipoServicio, nombre: e.target.value })} minLength={2} maxLength={100} required /><Campo etiqueta="Precio base (Bs)" type="number" min="0.01" step="0.01" value={tipoServicio.precioBase} onChange={(e) => setTipoServicio({ ...tipoServicio, precioBase: e.target.value })} required /><Mensaje>{errorAccion}</Mensaje><div className="modal-acciones"><Boton variante="secundario" type="button" onClick={() => setTipoServicio(null)}>Cancelar</Boton><Boton type="submit">Guardar tipo</Boton></div></form></Modal>}
  </div>
}
