import { useState } from 'react'
import { Pencil, Plus, RotateCcw, Trash2, UserRound } from 'lucide-react'
import { api, parametros } from '../servicios/api.js'
import { useListaApi } from '../hooks/useListaApi.js'
import { Boton, CabeceraPagina, Campo, CampoSeleccion, Cargando, ErrorLista, FiltroBusqueda, Mensaje, Modal, Paginacion, Panel, Tabla } from '../componentes/ComponentesUI.jsx'

const vacia = { tipoDocumento: 'CI', numeroDocumento: '', complemento: '', nombreRazonSocial: '', email: '', telefono: '' }

export function Personas() {
  const [buscar, setBuscar] = useState('')
  const [pagina, setPagina] = useState(1)
  const [eliminados, setEliminados] = useState(false)
  const [persona, setPersona] = useState(null)
  const [errorAccion, setErrorAccion] = useState('')
  const [exito, setExito] = useState('')
  const ruta = `/personas?${parametros({ page: pagina, limit: 20, q: buscar, eliminados: eliminados || undefined })}`
  const lista = useListaApi(ruta)

  async function guardar(evento) {
    evento.preventDefault()
    setErrorAccion('')
    const editar = Boolean(persona.id)
    const body = { ...persona, complemento: persona.complemento || undefined, email: persona.email || undefined, telefono: persona.telefono || undefined }
    try {
      await api(editar ? `/personas/${persona.id}` : '/personas', { method: editar ? 'PATCH' : 'POST', body })
      setPersona(null)
      lista.recargar()
      setExito(editar ? 'Persona actualizada.' : 'Persona registrada.')
    } catch (fallo) { setErrorAccion(fallo.message) }
  }

  async function cambiarEstado(p) {
    const restaurar = Boolean(p.deletedAt)
    if (!window.confirm(`${restaurar ? '¿Restaurar' : '¿Eliminar'} a ${p.nombreRazonSocial}?`)) return
    try {
      await api(`/personas/${p.id}${restaurar ? '/restaurar' : ''}`, { method: restaurar ? 'POST' : 'DELETE', ...(restaurar ? { body: {} } : {}) })
      lista.recargar()
      setExito(restaurar ? 'Persona restaurada.' : 'Persona eliminada.')
    } catch (fallo) { setErrorAccion(fallo.message) }
  }

  const columnas = [
    { clave: 'persona', titulo: 'Persona', render: (p) => <span className="celda-producto"><span className="miniatura-producto"><UserRound size={17} /></span><span><strong>{p.nombreRazonSocial}</strong><small>{p.email || 'Sin correo'}</small></span></span> },
    { clave: 'documento', titulo: 'Documento', render: (p) => `${p.tipoDocumento} ${p.numeroDocumento}${p.complemento ? `-${p.complemento}` : ''}` },
    { clave: 'telefono', titulo: 'Teléfono', render: (p) => p.telefono || '—' },
    { clave: 'acciones', titulo: '', render: (p) => <div className="acciones-tabla">{!p.deletedAt && <button className="boton-icono" aria-label="Editar persona" onClick={() => setPersona({ ...vacia, ...p })}><Pencil size={16} /></button>}<button className="boton-icono" aria-label={p.deletedAt ? 'Restaurar persona' : 'Eliminar persona'} onClick={() => cambiarEstado(p)}>{p.deletedAt ? <RotateCcw size={16} /> : <Trash2 size={16} />}</button></div> },
  ]

  return <div className="contenido-pagina">
    <CabeceraPagina etiqueta="CLIENTES" titulo="Personas" descripcion="Mantén a mano los datos de clientes y contactos de la papelería." accion={<Boton onClick={() => { setErrorAccion(''); setPersona({ ...vacia }) }}><Plus size={17} /> Nueva persona</Boton>} />
    {exito && <Mensaje tipo="exito" onCerrar={() => setExito('')}>{exito}</Mensaje>}
    {errorAccion && !persona && <Mensaje>{errorAccion}</Mensaje>}
    <div className="barra-herramientas"><FiltroBusqueda valor={buscar} alCambiar={(v) => { setBuscar(v); setPagina(1) }} placeholder="Buscar por nombre o documento…" /><label className="control-check"><input type="checkbox" checked={eliminados} onChange={(e) => { setEliminados(e.target.checked); setPagina(1) }} /> Ver eliminados</label></div>
    <Panel titulo="Directorio de personas" descripcion="Los clientes registrados pueden asociarse a ventas y servicios.">{lista.cargando ? <Cargando /> : lista.error ? <ErrorLista error={lista.error} reintentar={lista.recargar} /> : <><Tabla columnas={columnas} filas={lista.data} vacio="Aún no hay personas registradas." /><Paginacion pagina={lista.page} totalPaginas={lista.totalPages} total={lista.total} onCambiar={setPagina} /></>}</Panel>
    {persona && <Modal titulo={persona.id ? 'Editar persona' : 'Registrar persona'} descripcion="El número de documento debe ser único." onCerrar={() => setPersona(null)}>
      <form className="formulario formulario-rejilla" onSubmit={guardar}>
        <CampoSeleccion etiqueta="Tipo de documento" value={persona.tipoDocumento} onChange={(e) => setPersona({ ...persona, tipoDocumento: e.target.value })} opciones={['CI', 'NIT', 'CEX', 'PASAPORTE'].map((x) => ({ valor: x, etiqueta: x }))} />
        <Campo etiqueta="Número de documento" value={persona.numeroDocumento} onChange={(e) => setPersona({ ...persona, numeroDocumento: e.target.value })} minLength={4} maxLength={20} required />
        <Campo etiqueta="Complemento (opcional)" value={persona.complemento || ''} onChange={(e) => setPersona({ ...persona, complemento: e.target.value.toUpperCase() })} maxLength={2} />
        <Campo etiqueta="Nombre o razón social" value={persona.nombreRazonSocial} onChange={(e) => setPersona({ ...persona, nombreRazonSocial: e.target.value })} minLength={2} maxLength={150} required />
        <Campo etiqueta="Correo (opcional)" type="email" value={persona.email || ''} onChange={(e) => setPersona({ ...persona, email: e.target.value })} maxLength={120} />
        <Campo etiqueta="Teléfono (opcional)" value={persona.telefono || ''} onChange={(e) => setPersona({ ...persona, telefono: e.target.value })} maxLength={20} />
        <div className="campo-completo"><Mensaje>{errorAccion}</Mensaje></div><div className="modal-acciones campo-completo"><Boton variante="secundario" type="button" onClick={() => setPersona(null)}>Cancelar</Boton><Boton type="submit">Guardar persona</Boton></div>
      </form>
    </Modal>}
  </div>
}
