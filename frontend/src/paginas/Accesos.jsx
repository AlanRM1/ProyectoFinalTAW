import { useState } from 'react'
import { Activity, RefreshCw } from 'lucide-react'
import { fechaHora } from '../servicios/api.js'
import { useListaApi } from '../hooks/useListaApi.js'
import { Boton, CabeceraPagina, Cargando, ErrorLista, Estado, Paginacion, Panel, Tabla } from '../componentes/ComponentesUI.jsx'

export function Accesos() {
  const [pagina, setPagina] = useState(1)
  const lista = useListaApi(`/auth/access-logs?page=${pagina}&limit=20`)
  const columnas = [
    { clave: 'fechaHora', titulo: 'Fecha y hora', render: (fila) => fechaHora(fila.fechaHora) },
    { clave: 'email', titulo: 'Usuario', render: (fila) => <span><strong>{fila.email}</strong><small>ID: {fila.usuarioId ?? 'no identificado'}</small></span> },
    { clave: 'evento', titulo: 'Evento', render: (fila) => <Estado tipo={fila.evento === 'INGRESO' ? 'correcto' : 'neutral'}>{fila.evento}</Estado> },
    { clave: 'ip', titulo: 'Dirección IP' },
    { clave: 'navegador', titulo: 'Navegador', render: (fila) => fila.navegador || '—' },
  ]
  return <div className="contenido-pagina">
    <CabeceraPagina etiqueta="SEGURIDAD" titulo="Registro de accesos" descripcion="Historial de ingresos y cierres de sesión registrados por la API." accion={<Boton variante="secundario" onClick={lista.recargar}><RefreshCw size={16} /> Actualizar</Boton>} />
    <Panel titulo="Bitácora de actividad" descripcion="La dirección IP y el navegador provienen de la solicitud recibida por el backend.">
      {lista.cargando ? <Cargando /> : lista.error ? <ErrorLista error={lista.error} reintentar={lista.recargar} /> : <><Tabla columnas={columnas} filas={lista.data} vacio="Aún no se registran accesos." /><Paginacion pagina={pagina} totalPaginas={Math.max(1, Math.ceil(lista.total / lista.limit))} total={lista.total} onCambiar={setPagina} /></>}
    </Panel>
    <p className="nota-reportes"><Activity size={15} /> Cada evento refleja el registro guardado en la bitácora del backend.</p>
  </div>
}
