import { useCallback, useEffect, useState } from 'react'
import { Download, FileBarChart, FileDown, RefreshCw } from 'lucide-react'
import { api, fechaHoy, moneda } from '../servicios/api.js'
import { Boton, CabeceraPagina, Campo, Cargando, ErrorLista, Panel } from '../componentes/ComponentesUI.jsx'

function inicioPeriodo() {
  const fecha = new Date()
  fecha.setMonth(fecha.getMonth() - 5)
  return new Date(fecha.getTime() - fecha.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

const periodoInicial = { desde: inicioPeriodo(), hasta: fechaHoy() }

function consultaPeriodo(desde, hasta) {
  const query = new URLSearchParams()
  if (desde) query.set('desde', desde)
  if (hasta) query.set('hasta', hasta)
  return query.toString()
}

async function consultarReportes(desde, hasta) {
  const filtro = consultaPeriodo(desde, hasta)
  const [dashboard, finanzas, productos, servicios, pagos] = await Promise.all([
    api('/reportes/dashboard'),
    api(`/reportes/estadisticas/ingresos-egresos?${filtro}`),
    api(`/reportes/estadisticas/top-productos?${filtro}`),
    api(`/reportes/estadisticas/servicios?${filtro}`),
    api(`/reportes/estadisticas/metodos-pago?${filtro}`),
  ])
  return { dashboard, finanzas, productos, servicios, pagos }
}

function GraficoComparativo({ datos = [] }) {
  const maximo = Math.max(1, ...datos.flatMap((fila) => [Number(fila.ingresos), Number(fila.egresos)]))
  if (!datos.length) return <div className="estado-vacio">No hay movimientos en este periodo.</div>
  return <div className="grafico-barras" role="img" aria-label="Comparación de ingresos y egresos">
    {datos.map((fila) => <div className="grafico-grupo" key={fila.periodo}>
      <div className="grafico-columnas">
        <span className="barra-grafico ingreso" title={`Ingresos ${moneda(fila.ingresos)}`} style={{ height: `${Math.max(3, Number(fila.ingresos) / maximo * 100)}%` }} />
        <span className="barra-grafico egreso" title={`Egresos ${moneda(fila.egresos)}`} style={{ height: `${Math.max(3, Number(fila.egresos) / maximo * 100)}%` }} />
      </div>
      <small>{fila.periodo}</small>
    </div>)}
  </div>
}

function ListaBarras({ datos = [], etiqueta, valor, formato = (n) => moneda(n) }) {
  const maximo = Math.max(1, ...datos.map((fila) => Number(fila[valor])))
  if (!datos.length) return <div className="estado-vacio">No hay datos para mostrar.</div>
  return <div className="lista-barras">{datos.map((fila, i) => <div className="fila-barra" key={`${fila[etiqueta]}-${i}`}>
    <div className="fila-barra-titulo"><strong>{fila[etiqueta]}</strong><span>{formato(fila[valor])}</span></div>
    <div className="pista-barra"><i style={{ width: `${Math.max(2, Number(fila[valor]) / maximo * 100)}%` }} /></div>
  </div>)}</div>
}

export function Reportes() {
  const [desde, setDesde] = useState(periodoInicial.desde)
  const [hasta, setHasta] = useState(periodoInicial.hasta)
  const [datos, setDatos] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [descargando, setDescargando] = useState('')

  const cargar = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      setDatos(await consultarReportes(desde, hasta))
    } catch (fallo) { setError(fallo.message) } finally { setCargando(false) }
  }, [desde, hasta])

  useEffect(() => {
    let vigente = true
    consultarReportes(periodoInicial.desde, periodoInicial.hasta).then((resultado) => {
      if (vigente) setDatos(resultado)
    }).catch((fallo) => {
      if (vigente) setError(fallo.message)
    }).finally(() => {
      if (vigente) setCargando(false)
    })
    return () => { vigente = false }
  }, [])

  async function descargar(tipo) {
    setDescargando(tipo)
    setError('')
    try {
      const consulta = consultaPeriodo(desde, hasta)
      const ruta = `/reportes/pdf/${tipo}${tipo === 'inventario' || !consulta ? '' : `?${consulta}`}`
      const archivo = await api(ruta)
      const url = URL.createObjectURL(archivo)
      const enlace = document.createElement('a')
      enlace.href = url
      enlace.download = `reporte-${tipo}.pdf`
      enlace.click()
      URL.revokeObjectURL(url)
    } catch (fallo) { setError(fallo.message) } finally { setDescargando('') }
  }

  return <div className="contenido-pagina">
    <CabeceraPagina etiqueta="INFORMACIÓN DEL NEGOCIO" titulo="Reportes y estadísticas" descripcion="Analiza la actividad, el inventario y los resultados de tu papelería." accion={<Boton variante="secundario" onClick={cargar} disabled={cargando}><RefreshCw size={16} /> Actualizar</Boton>} />
    <Panel titulo="Periodo de consulta" descripcion="Selecciona las fechas para actualizar las estadísticas y reportes.">
      <div className="filtros-periodo"><Campo etiqueta="Desde" type="date" value={desde} max={hasta} onChange={(e) => setDesde(e.target.value)} /><Campo etiqueta="Hasta" type="date" min={desde} max={fechaHoy()} value={hasta} onChange={(e) => setHasta(e.target.value)} /><Boton onClick={cargar} disabled={cargando}><FileBarChart size={16} /> Aplicar periodo</Boton></div>
    </Panel>
    <div className="acciones-pdf">
      {[['ventas', 'Reporte de ventas'], ['inventario', 'Reporte de inventario'], ['finanzas', 'Reporte financiero']].map(([tipo, titulo]) => <Boton key={tipo} variante="secundario" disabled={Boolean(descargando)} onClick={() => descargar(tipo)}><FileDown size={16} />{descargando === tipo ? 'Generando…' : titulo}</Boton>)}
    </div>
    {error && <ErrorLista error={error} reintentar={cargar} />}
    {cargando ? <Cargando /> : datos && <>
      <section className="tarjetas-resumen tarjetas-reportes">
        <article className="tarjeta-resumen"><div className="resumen-arriba"><span>Ventas de hoy</span></div><strong>{moneda(datos.dashboard.ventasHoy.total)}</strong><small>{datos.dashboard.ventasHoy.cantidad} operaciones</small></article>
        <article className="tarjeta-resumen"><div className="resumen-arriba"><span>Ingresos del mes</span></div><strong>{moneda(datos.dashboard.mes.ingresos)}</strong><small>Ventas y servicios</small></article>
        <article className="tarjeta-resumen"><div className="resumen-arriba"><span>Egresos del mes</span></div><strong>{moneda(datos.dashboard.mes.egresos)}</strong><small>Gastos registrados</small></article>
        <article className="tarjeta-resumen"><div className="resumen-arriba"><span>Ganancia estimada</span></div><strong>{moneda(datos.dashboard.mes.ganancia)}</strong><small>{datos.dashboard.productosBajoStock} productos con stock bajo</small></article>
      </section>
      <div className="rejilla-reportes">
        <Panel titulo="Ingresos y egresos" descripcion="Comparación mensual del periodo seleccionado."><div className="leyenda-grafico"><span><i className="ingreso" /> Ingresos</span><span><i className="egreso" /> Egresos</span></div><GraficoComparativo datos={datos.finanzas.datos} /></Panel>
        <Panel titulo="Métodos de pago" descripcion="Distribución de ventas y servicios."><ListaBarras datos={datos.pagos.datos} etiqueta="metodoPago" valor="monto" /></Panel>
        <Panel titulo="Productos más vendidos" descripcion="Unidades vendidas en el periodo."><ListaBarras datos={datos.productos.datos} etiqueta="nombre" valor="cantidad" formato={(n) => `${n} unidades`} /></Panel>
        <Panel titulo="Servicios realizados" descripcion="Ingresos generados por tipo de servicio."><ListaBarras datos={datos.servicios.datos} etiqueta="servicio" valor="monto" /></Panel>
      </div>
      <p className="nota-reportes"><Download size={15} /> Los archivos PDF se generan con los datos vigentes del backend.</p>
    </>}
  </div>
}
