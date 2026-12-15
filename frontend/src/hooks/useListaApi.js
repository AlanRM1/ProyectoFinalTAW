import { useEffect, useState } from 'react'
import { api } from '../servicios/api.js'

export function useListaApi(ruta) {
  const [estado, setEstado] = useState({
    clave: '',
    resultado: { data: [], total: 0, page: 1, limit: 20, totalPages: 1 },
    error: '',
  })
  const [version, setVersion] = useState(0)
  const clave = `${ruta}\u0000${version}`

  useEffect(() => {
    let vigente = true
    api(ruta).then((datos) => {
      if (vigente) {
        const resultado = Array.isArray(datos) ? { data: datos, total: datos.length, page: 1, limit: datos.length, totalPages: 1 } : datos
        setEstado({ clave, resultado, error: '' })
      }
    }).catch((fallo) => {
      if (vigente) setEstado((actual) => ({ ...actual, clave, error: fallo.message }))
    })
    return () => { vigente = false }
  }, [clave, ruta])

  return {
    ...estado.resultado,
    cargando: estado.clave !== clave,
    error: estado.clave === clave ? estado.error : '',
    recargar: () => setVersion((actual) => actual + 1),
  }
}
