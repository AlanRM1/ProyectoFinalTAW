import { useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, CircleDollarSign, Plus, ReceiptText, Trash2 } from 'lucide-react'
import { api, fechaHora, fechaHoy, moneda, parametros } from '../servicios/api.js'
import { useListaApi } from '../hooks/useListaApi.js'
import { Boton, CabeceraPagina, Campo, CampoSeleccion, Cargando, ErrorLista, Estado, Mensaje, Modal, Panel, Tabla } from '../componentes/ComponentesUI.jsx'

export function Finanzas() {
  const [movimiento, setMovimiento] = useState(null)
  const [errorAccion, setErrorAccion] = useState('')
  const [exito, setExito] = useState('')
  const [incluirAnulados, setIncluirAnulados] = useState(false)
  const [rango, setRango] = useState({ desde: '', hasta: '' })
  const queryRango = parametros({ ...rango })
  const resumen = useListaApi(`/finanzas/resumen${queryRango ? `?${queryRango}` : ''}`)
  const lista = useListaApi(`/finanzas/movimientos?${parametros({ page: 1, limit: 20, incluirAnulados: incluirAnulados || undefined, ...rango })}`)

  async function registrar(evento) {
    evento.preventDefault()
    setErrorAccion('')
    try {
      await api('/finanzas/movimientos', { method: 'POST', body: { ...movimiento, monto: Number(movimiento.monto), fecha: movimiento.fecha || undefined } })
      setMovimiento(null)
      lista.recargar()
      resumen.recargar()
      setExito('Movimiento financiero registrado.')
    } catch (fallo) { setErrorAccion(fallo.message) }
  }

  async function anular(mov) {
    if (!window.confirm(`¿Anular "${mov.concepto}"? El registro se conservará en el historial.`)) return
    try {
      await api(`/finanzas/movimientos/${mov.id}/anular`, { method: 'PATCH' })
      lista.recargar()
      resumen.recargar()
      setExito('Movimiento anulado; se conserva en el historial.')
    } catch (fallo) { setErrorAccion(fallo.message) }
  }

  const datosResumen = resumen.data || {}
  const columnas = [
    { clave: 'fecha', titulo: 'Fecha', render: (m) => fechaHora(m.fecha) },
    { clave: 'tipo', titulo: 'Tipo', render: (m) => <Estado tipo={m.tipo === 'INGRESO' ? 'correcto' : 'aviso'}>{m.tipo}</Estado> },
    { clave: 'origen', titulo: 'Origen' },
    { clave: 'concepto', titulo: 'Concepto', render: (m) => <span><strong>{m.concepto}</strong>{m.anulado && <small className="texto-error"> · anulado</small>}</span> },
    { clave: 'monto', titulo: 'Monto', render: (m) => <strong className={m.tipo === 'INGRESO' ? 'texto-verde' : ''}>{moneda(m.monto)}</strong> },
    { clave: 'acciones', titulo: '', render: (m) => ['GASTO', 'OTRO'].includes(m.origen) && !m.anulado && <button className="boton-icono" title="Anular movimiento" onClick={() => anular(m)}><Trash2 size={16} /></button> },
  ]

  return <div className="contenido-pagina">
    <CabeceraPagina etiqueta="LIBRO ECONÓMICO" titulo="Ingresos y egresos" descripcion="Consulta el movimiento financiero del negocio y registra gastos manuales." accion={<Boton onClick={() => { setErrorAccion(''); setMovimiento({ tipo: 'EGRESO', origen: 'GASTO', concepto: '', monto: '', fecha: fechaHoy() }) }}><Plus size={17} /> Registrar gasto</Boton>} />
    {exito && <Mensaje tipo="exito" onCerrar={() => setExito('')}>{exito}</Mensaje>}
    {errorAccion && !movimiento && <Mensaje>{errorAccion}</Mensaje>}
    <section className="filtros-fecha"><span>Período</span><Campo etiqueta="Desde" type="date" value={rango.desde} onChange={(e) => setRango({ ...rango, desde: e.target.value })} /><Campo etiqueta="Hasta" type="date" value={rango.hasta} onChange={(e) => setRango({ ...rango, hasta: e.target.value })} /><button className="enlace-simple" onClick={() => setRango({ desde: '', hasta: '' })}>Limpiar</button></section>
    {resumen.error && <Mensaje>{resumen.error}</Mensaje>}
    <section className="tarjetas-resumen tarjetas-finanzas"><article className="tarjeta-resumen"><div className="resumen-arriba"><span>Ingresos</span><span className="resumen-icono verde"><ArrowDownLeft size={19} /></span></div><strong>{moneda(datosResumen.ingresos)}</strong><small>Operaciones no anuladas</small></article><article className="tarjeta-resumen"><div className="resumen-arriba"><span>Egresos</span><span className="resumen-icono naranja"><ArrowUpRight size={19} /></span></div><strong>{moneda(datosResumen.egresos)}</strong><small>Compras, gastos y otros</small></article><article className="tarjeta-resumen"><div className="resumen-arriba"><span>Ganancia neta</span><span className="resumen-icono azul"><CircleDollarSign size={19} /></span></div><strong>{moneda(datosResumen.ganancia)}</strong><small>Ingresos menos egresos</small></article></section>
    <Panel titulo="Libro de movimientos" descripcion="Ventas, servicios y compras se asientan automáticamente." accion={<label className="control-check"><input type="checkbox" checked={incluirAnulados} onChange={(e) => setIncluirAnulados(e.target.checked)} /> Incluir anulados</label>}>{lista.cargando ? <Cargando /> : lista.error ? <ErrorLista error={lista.error} reintentar={lista.recargar} /> : <Tabla columnas={columnas} filas={lista.data} vacio="No hay movimientos financieros en este período." />}</Panel>
    {movimiento && <Modal titulo="Registrar movimiento manual" descripcion="Para registrar ingresos/egresos externos al flujo automático." onCerrar={() => setMovimiento(null)}><form className="formulario" onSubmit={registrar}><CampoSeleccion etiqueta="Tipo de movimiento" value={movimiento.tipo} onChange={(e) => setMovimiento({ ...movimiento, tipo: e.target.value, origen: e.target.value === 'INGRESO' ? 'OTRO' : 'GASTO' })} opciones={[{ valor: 'EGRESO', etiqueta: 'Egreso' }, { valor: 'INGRESO', etiqueta: 'Ingreso' }]} /><CampoSeleccion etiqueta="Categoría" value={movimiento.origen} onChange={(e) => setMovimiento({ ...movimiento, origen: e.target.value })} opciones={movimiento.tipo === 'EGRESO' ? [{ valor: 'GASTO', etiqueta: 'Gasto' }, { valor: 'OTRO', etiqueta: 'Otro' }] : [{ valor: 'OTRO', etiqueta: 'Otro ingreso' }]} /><Campo etiqueta="Concepto" value={movimiento.concepto} onChange={(e) => setMovimiento({ ...movimiento, concepto: e.target.value })} minLength={3} maxLength={200} required /><Campo etiqueta="Monto (Bs)" type="number" min="0.01" step="0.01" value={movimiento.monto} onChange={(e) => setMovimiento({ ...movimiento, monto: e.target.value })} required /><Campo etiqueta="Fecha" type="date" value={movimiento.fecha} onChange={(e) => setMovimiento({ ...movimiento, fecha: e.target.value })} /><Mensaje>{errorAccion}</Mensaje><div className="modal-acciones"><Boton variante="secundario" type="button" onClick={() => setMovimiento(null)}>Cancelar</Boton><Boton type="submit"><ReceiptText size={16} /> Guardar movimiento</Boton></div></form></Modal>}
  </div>
}
