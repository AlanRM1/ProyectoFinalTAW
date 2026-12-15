import { useState } from 'react'
import { KeyRound, Pencil, Plus, RotateCcw, ShieldCheck, Trash2, UserRoundPlus } from 'lucide-react'
import { api, evaluarFortaleza, parametros } from '../servicios/api.js'
import { useListaApi } from '../hooks/useListaApi.js'
import { Boton, CabeceraPagina, Campo, CampoSeleccion, Cargando, ErrorLista, Estado, FiltroBusqueda, Mensaje, Modal, Paginacion, Panel, Tabla } from '../componentes/ComponentesUI.jsx'

const nuevoUsuario = { ci: '', complemento: '', nombre: '', cargo: 'Vendedor', email: '', password: '', rol: 'VENDEDOR' }

export function Usuarios() {
  const [buscar, setBuscar] = useState('')
  const [pagina, setPagina] = useState(1)
  const [eliminados, setEliminados] = useState(false)
  const [modal, setModal] = useState(false)
  const [formulario, setFormulario] = useState(nuevoUsuario)
  const [empleadoEditar, setEmpleadoEditar] = useState(null)
  const [errorAccion, setErrorAccion] = useState('')
  const [exito, setExito] = useState('')
  const empleados = useListaApi(`/empleados?${parametros({ page: pagina, limit: 20, q: buscar, eliminados: eliminados || undefined })}`)
  const fortaleza = evaluarFortaleza(formulario.password)

  async function registrar(evento) {
    evento.preventDefault()
    setErrorAccion('')
    try {
      await api('/auth/register', { method: 'POST', body: { ...formulario, complemento: formulario.complemento || undefined } })
      setModal(false)
      setFormulario(nuevoUsuario)
      empleados.recargar()
      setExito('Usuario y empleado registrados correctamente.')
    } catch (fallo) { setErrorAccion(fallo.message) }
  }

  async function cambiarUsuario(usuario, cambios) {
    try {
      await api(`/usuarios/${usuario.id}`, { method: 'PATCH', body: cambios })
      empleados.recargar()
      setExito('Permisos o estado de la cuenta actualizados.')
    } catch (fallo) { setErrorAccion(fallo.message) }
  }

  async function desbloquear(usuario) {
    try {
      await api(`/usuarios/${usuario.id}/desbloquear`, { method: 'POST', body: {} })
      empleados.recargar()
      setExito('Cuenta desbloqueada.')
    } catch (fallo) { setErrorAccion(fallo.message) }
  }

  async function cambiarEmpleado(empleado) {
    const restaurar = Boolean(empleado.deletedAt)
    if (!window.confirm(`${restaurar ? '¿Restaurar' : '¿Eliminar'} al empleado ${empleado.persona?.nombre}?`)) return
    try {
      await api(`/empleados/${empleado.id}${restaurar ? '/restaurar' : ''}`, { method: restaurar ? 'POST' : 'DELETE', ...(restaurar ? { body: {} } : {}) })
      empleados.recargar()
      setExito(restaurar ? 'Empleado restaurado.' : 'Empleado eliminado lógicamente; su cuenta queda inactiva.')
    } catch (fallo) { setErrorAccion(fallo.message) }
  }

  async function guardarCargo(evento) {
    evento.preventDefault()
    try {
      await api(`/empleados/${empleadoEditar.id}`, { method: 'PATCH', body: { cargo: empleadoEditar.cargo } })
      setEmpleadoEditar(null)
      empleados.recargar()
      setExito('Datos del empleado actualizados.')
    } catch (fallo) { setErrorAccion(fallo.message) }
  }

  const columnas = [
    { clave: 'empleado', titulo: 'Empleado', render: (e) => <span><strong>{e.persona?.nombre || '—'}</strong><small>{e.persona?.numeroDocumento || 'Sin documento'} · {e.cargo}</small></span> },
    { clave: 'cuenta', titulo: 'Cuenta', render: (e) => <span><strong>{e.usuario?.email || 'Sin usuario'}</strong><small>{e.usuario?.rol || '—'}</small></span> },
    { clave: 'estado', titulo: 'Estado', render: (e) => <Estado tipo={e.deletedAt ? 'peligro' : e.usuario?.estado === 'ACTIVO' ? 'correcto' : 'aviso'}>{e.deletedAt ? 'Eliminado' : e.usuario?.estado || '—'}</Estado> },
    { clave: 'acciones', titulo: 'Acciones', render: (e) => <div className="acciones-tabla">
      {!e.deletedAt && <>
        <button className="boton-icono" title="Editar cargo" onClick={() => { setErrorAccion(''); setEmpleadoEditar({ id: e.id, cargo: e.cargo }) }}><Pencil size={16} /></button>
        {e.usuario && <select className="selector-tabla" aria-label={`Rol de ${e.persona?.nombre}`} value={e.usuario.rol} onChange={(evento) => cambiarUsuario(e.usuario, { rol: evento.target.value })}><option value="VENDEDOR">Vendedor</option><option value="ADMIN">Administrador</option></select>}
        {e.usuario && <select className="selector-tabla" aria-label={`Estado de ${e.persona?.nombre}`} value={e.usuario.estado} onChange={(evento) => cambiarUsuario(e.usuario, { estado: evento.target.value })}><option value="ACTIVO">Activo</option><option value="INACTIVO">Inactivo</option></select>}
        {e.usuario?.bloqueadoHasta && <button className="boton-icono" title="Desbloquear cuenta" onClick={() => desbloquear(e.usuario)}><KeyRound size={16} /></button>}
      </>}
      <button className="boton-icono" title={e.deletedAt ? 'Restaurar' : 'Eliminar'} onClick={() => cambiarEmpleado(e)}>{e.deletedAt ? <RotateCcw size={16} /> : <Trash2 size={16} />}</button>
    </div> },
  ]

  return <div className="contenido-pagina">
    <CabeceraPagina etiqueta="EQUIPO Y PERMISOS" titulo="Usuarios" descripcion="Administra las cuentas, roles y datos de empleados." accion={<Boton onClick={() => { setErrorAccion(''); setFormulario(nuevoUsuario); setModal(true) }}><UserRoundPlus size={17} /> Registrar usuario</Boton>} />
    {exito && <Mensaje tipo="exito" onCerrar={() => setExito('')}>{exito}</Mensaje>}
    {errorAccion && !modal && !empleadoEditar && <Mensaje>{errorAccion}</Mensaje>}
    <div className="barra-herramientas"><FiltroBusqueda valor={buscar} alCambiar={(v) => { setBuscar(v); setPagina(1) }} placeholder="Buscar por nombre, CI o correo…" /><label className="control-check"><input type="checkbox" checked={eliminados} onChange={(e) => { setEliminados(e.target.checked); setPagina(1) }} /> Ver eliminados</label><span className="nota-permisos"><ShieldCheck size={16} /> Solo ADMIN</span></div>
    <Panel titulo="Cuentas y empleados" descripcion="El acceso de vendedores está limitado a las funciones de operación.">
      {empleados.cargando ? <Cargando /> : empleados.error ? <ErrorLista error={empleados.error} reintentar={empleados.recargar} /> : <><Tabla columnas={columnas} filas={empleados.data} vacio={eliminados ? 'No hay empleados eliminados.' : 'No hay empleados registrados.'} /><Paginacion pagina={empleados.page} totalPaginas={empleados.totalPages} total={empleados.total} onCambiar={setPagina} /></>}
    </Panel>
    {modal && <Modal titulo="Registrar usuario" descripcion="Se crearán de forma conjunta el perfil del empleado y su cuenta de acceso." onCerrar={() => setModal(false)} ancho="modal-ancho">
      <form className="formulario formulario-rejilla" onSubmit={registrar}>
        <Campo etiqueta="Nombre completo" value={formulario.nombre} onChange={(e) => setFormulario({ ...formulario, nombre: e.target.value })} minLength={3} maxLength={150} required />
        <Campo etiqueta="CI (5 a 10 dígitos)" inputMode="numeric" pattern="[0-9]{5,10}" value={formulario.ci} onChange={(e) => setFormulario({ ...formulario, ci: e.target.value })} required />
        <Campo etiqueta="Complemento (opcional)" value={formulario.complemento} onChange={(e) => setFormulario({ ...formulario, complemento: e.target.value.toUpperCase() })} maxLength={2} pattern="[0-9A-Z]{1,2}" />
        <Campo etiqueta="Cargo" value={formulario.cargo} onChange={(e) => setFormulario({ ...formulario, cargo: e.target.value })} minLength={3} maxLength={80} required />
        <Campo etiqueta="Correo electrónico" type="email" value={formulario.email} onChange={(e) => setFormulario({ ...formulario, email: e.target.value })} maxLength={120} required />
        <CampoSeleccion etiqueta="Rol" value={formulario.rol} onChange={(e) => setFormulario({ ...formulario, rol: e.target.value })} opciones={[{ valor: 'VENDEDOR', etiqueta: 'Vendedor' }, { valor: 'ADMIN', etiqueta: 'Administrador' }]} />
        <Campo className="campo-completo" etiqueta="Contraseña inicial" type="password" autoComplete="new-password" value={formulario.password} onChange={(e) => setFormulario({ ...formulario, password: e.target.value })} minLength={8} maxLength={64} required />
        <div className={`fortaleza fortaleza-${fortaleza.toLowerCase()} campo-completo`}><span>Fortaleza: {fortaleza.toLowerCase()}</span><i /></div>
        {errorAccion && <Mensaje>{errorAccion}</Mensaje>}
        <div className="modal-acciones campo-completo"><Boton variante="secundario" type="button" onClick={() => setModal(false)}>Cancelar</Boton><Boton type="submit" disabled={fortaleza === 'DEBIL'}><Plus size={16} /> Crear cuenta</Boton></div>
      </form>
    </Modal>}
    {empleadoEditar && <Modal titulo="Editar empleado" onCerrar={() => setEmpleadoEditar(null)}><form className="formulario" onSubmit={guardarCargo}><Campo etiqueta="Cargo" value={empleadoEditar.cargo} onChange={(e) => setEmpleadoEditar({ ...empleadoEditar, cargo: e.target.value })} minLength={3} maxLength={80} required />{errorAccion && <Mensaje>{errorAccion}</Mensaje>}<div className="modal-acciones"><Boton variante="secundario" type="button" onClick={() => setEmpleadoEditar(null)}>Cancelar</Boton><Boton type="submit">Guardar</Boton></div></form></Modal>}
  </div>
}
