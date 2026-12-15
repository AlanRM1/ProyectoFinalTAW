export function paginado<T>(data: T[], total: number, p: { page: number; limit: number }) {
  return { data, total, page: p.page, limit: p.limit, totalPages: Math.max(1, Math.ceil(total / p.limit)) };
}

/** Escapa % y _ para usarlos dentro de un ILIKE. */
export const escapeLike = (texto: string) => texto.replace(/[\\%_]/g, '\\$&');

/** Redondea dinero a 2 decimales. */
export const redondear = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
