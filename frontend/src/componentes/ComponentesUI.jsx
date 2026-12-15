import { AlertCircle, Check, ChevronLeft, ChevronRight, LoaderCircle, Search, X } from 'lucide-react'

export function CabeceraPagina({ etiqueta, titulo, descripcion, accion }) {
  return (
    <div className="cabecera-pagina">
      <div>
        {etiqueta && <span className="sobretitulo">{etiqueta}</span>}
        <h1>{titulo}</h1>
        {descripcion && <p>{descripcion}</p>}
      </div>
      {accion}
    </div>
  )
}

export function Panel({ titulo, descripcion, accion, children, className = '' }) {
  return (
    <section className={`panel ${className}`}>
      {(titulo || accion) && (
        <div className="panel-cabecera">
          <div>{titulo && <h2>{titulo}</h2>}{descripcion && <p>{descripcion}</p>}</div>
          {accion}
        </div>
      )}
      {children}
    </section>
  )
}

export function Boton({ children, variante = 'primario', className = '', ...props }) {
  return <button className={`boton boton-${variante} ${className}`} {...props}>{children}</button>
}

export function Estado({ children, tipo = 'neutral' }) {
  return <span className={`estado estado-${tipo}`}>{children}</span>
}

export function Mensaje({ tipo = 'error', children, onCerrar }) {
  if (!children) return null
  return (
    <div className={`mensaje mensaje-${tipo}`} role={tipo === 'error' ? 'alert' : 'status'}>
      {tipo === 'error' ? <AlertCircle size={17} /> : <Check size={17} />}
      <span>{children}</span>
      {onCerrar && <button className="mensaje-cerrar" type="button" onClick={onCerrar} aria-label="Cerrar"><X size={16} /></button>}
    </div>
  )
}

export function Cargando({ texto = 'Cargando información…' }) {
  return <div className="cargando"><LoaderCircle className="gira" size={20} />{texto}</div>
}

export function ErrorLista({ error, reintentar }) {
  return <div className="estado-vacio"><AlertCircle size={23} /><strong>No se pudo cargar la información</strong><p>{error}</p>{reintentar && <Boton variante="secundario" onClick={reintentar}>Reintentar</Boton>}</div>
}

export function Tabla({ columnas, filas, vacio = 'No hay registros para mostrar.' }) {
  if (!filas?.length) return <div className="estado-vacio"><Search size={22} /><p>{vacio}</p></div>
  return (
    <div className="tabla-contenedor">
      <table className="tabla">
        <thead><tr>{columnas.map((columna) => <th key={columna.clave}>{columna.titulo}</th>)}</tr></thead>
        <tbody>
          {filas.map((fila, indice) => (
            <tr key={fila.id ?? indice}>
              {columnas.map((columna) => <td key={columna.clave}>{columna.render ? columna.render(fila) : fila[columna.clave] ?? '—'}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Paginacion({ pagina, totalPaginas, total, onCambiar }) {
  return (
    <div className="paginacion">
      <span>{total} registro{total === 1 ? '' : 's'} · Página {pagina} de {totalPaginas}</span>
      <div>
        <button type="button" className="boton-icono" disabled={pagina <= 1} onClick={() => onCambiar(pagina - 1)} aria-label="Página anterior"><ChevronLeft size={18} /></button>
        <button type="button" className="boton-icono" disabled={pagina >= totalPaginas} onClick={() => onCambiar(pagina + 1)} aria-label="Página siguiente"><ChevronRight size={18} /></button>
      </div>
    </div>
  )
}

export function Modal({ titulo, descripcion, onCerrar, children, ancho = '' }) {
  return (
    <div className="modal-fondo" role="presentation" onMouseDown={(evento) => { if (evento.target === evento.currentTarget) onCerrar() }}>
      <section className={`modal ${ancho}`} role="dialog" aria-modal="true" aria-labelledby="modal-titulo">
        <header className="modal-cabecera"><div><h2 id="modal-titulo">{titulo}</h2>{descripcion && <p>{descripcion}</p>}</div><button type="button" className="boton-icono" onClick={onCerrar} aria-label="Cerrar"><X size={18} /></button></header>
        {children}
      </section>
    </div>
  )
}

export function Campo({ etiqueta, ayuda, className = '', ...props }) {
  return <label className={`campo ${className}`}><span>{etiqueta}</span><input {...props} />{ayuda && <small>{ayuda}</small>}</label>
}

export function FiltroBusqueda({ valor, alCambiar, placeholder = 'Buscar…' }) {
  return <label className="busqueda"><Search size={17} /><input value={valor} onChange={(evento) => alCambiar(evento.target.value)} placeholder={placeholder} /><kbd>⌘ K</kbd></label>
}

export function CampoSeleccion({ etiqueta, opciones, ...props }) {
  return <label className="campo"><span>{etiqueta}</span><select {...props}>{opciones.map((opcion) => <option key={opcion.valor} value={opcion.valor}>{opcion.etiqueta}</option>)}</select></label>
}
