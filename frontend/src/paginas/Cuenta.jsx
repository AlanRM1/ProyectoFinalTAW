import { useState } from 'react'
import { KeyRound, ShieldCheck, UserRound } from 'lucide-react'
import { api, evaluarFortaleza } from '../servicios/api.js'
import { Boton, CabeceraPagina, Campo, Mensaje, Panel } from '../componentes/ComponentesUI.jsx'

export function Cuenta({ usuario }) {
  const [datos, setDatos] = useState({ passwordActual: '', passwordNueva: '' })
  const [confirmacion, setConfirmacion] = useState('')
  const [error, setError] = useState('')
  const [exito, setExito] = useState('')
  const [cargando, setCargando] = useState(false)
  const fortaleza = evaluarFortaleza(datos.passwordNueva)

  async function cambiarClave(evento) {
    evento.preventDefault()
    setError('')
    setExito('')
    if (datos.passwordNueva !== confirmacion) {
      setError('Las contraseñas nuevas no coinciden.')
      return
    }
    setCargando(true)
    try {
      await api('/auth/change-password', { method: 'POST', body: datos })
      setDatos({ passwordActual: '', passwordNueva: '' })
      setConfirmacion('')
      setExito('Contraseña actualizada correctamente.')
    } catch (fallo) { setError(fallo.message) } finally { setCargando(false) }
  }

  return <div className="contenido-pagina">
    <CabeceraPagina etiqueta="PREFERENCIAS" titulo="Mi cuenta" descripcion="Consulta tu perfil y actualiza las credenciales de acceso." />
    <div className="rejilla-cuenta">
      <Panel titulo="Perfil" descripcion="Información de la sesión actual.">
        <div className="perfil-cuenta"><span className="perfil-cuenta-icono"><UserRound size={23} /></span><div><strong>{usuario.nombre || 'Usuario'}</strong><small>{usuario.email}</small></div></div>
        <div className="detalle-cuenta"><span>Rol</span><strong>{usuario.rol === 'ADMIN' ? 'Administrador' : 'Vendedor'}</strong></div>
        <div className="detalle-cuenta"><span>Acceso</span><strong><ShieldCheck size={15} /> Protegido por JWT</strong></div>
      </Panel>
      <Panel titulo="Cambiar contraseña" descripcion="El backend valida la contraseña y almacena solo su hash.">
        <form className="formulario" onSubmit={cambiarClave}>
          <Campo etiqueta="Contraseña actual" type="password" autoComplete="current-password" value={datos.passwordActual} onChange={(e) => setDatos({ ...datos, passwordActual: e.target.value })} maxLength={64} required />
          <Campo etiqueta="Nueva contraseña" type="password" autoComplete="new-password" value={datos.passwordNueva} onChange={(e) => setDatos({ ...datos, passwordNueva: e.target.value })} minLength={8} maxLength={64} required />
          <div className={`fortaleza fortaleza-${fortaleza.toLowerCase()}`}><span>Fortaleza: {fortaleza.toLowerCase()}</span><i /></div>
          <Campo etiqueta="Repetir nueva contraseña" type="password" autoComplete="new-password" value={confirmacion} onChange={(e) => setConfirmacion(e.target.value)} minLength={8} maxLength={64} required />
          {error && <Mensaje>{error}</Mensaje>}{exito && <Mensaje tipo="exito">{exito}</Mensaje>}
          <Boton type="submit" disabled={cargando || fortaleza === 'DEBIL'}><KeyRound size={16} /> {cargando ? 'Actualizando…' : 'Actualizar contraseña'}</Boton>
        </form>
      </Panel>
    </div>
  </div>
}
