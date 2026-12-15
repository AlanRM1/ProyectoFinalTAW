// PostgreSQL devuelve los decimal como string; esto los convierte a number.
export const decimalTransformer = {
  to: (valor?: number | null) => valor,
  from: (valor?: string | null) => (valor === null || valor === undefined ? valor : parseFloat(valor)),
};

// Columna estandar para dinero: usar con @Column({ ...dinero })
export const dinero = {
  type: 'decimal' as const,
  precision: 12,
  scale: 2,
  transformer: decimalTransformer,
};
