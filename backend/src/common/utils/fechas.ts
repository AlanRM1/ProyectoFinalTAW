import { BadRequestException } from '@nestjs/common';
import { ObjectLiteral, SelectQueryBuilder } from 'typeorm';

// Bolivia: UTC-4 todo el año (sin horario de verano). Las fechas "AAAA-MM-DD" que envia
// el front se interpretan como dias de La Paz, aunque el servidor corra en UTC.
export const ZONA_HORARIA = 'America/La_Paz';
const OFFSET = '-04:00';
export const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/;

function convertir(dia: string, fin: boolean) {
  const fecha = new Date(`${dia}T${fin ? '23:59:59.999' : '00:00:00.000'}${OFFSET}`);
  if (isNaN(fecha.getTime())) throw new BadRequestException(`Fecha inválida: ${dia}`);
  return fecha;
}

export const inicioDia = (dia: string) => convertir(dia, false);
export const finDia = (dia: string) => convertir(dia, true);

/** Fecha de hoy en La Paz como AAAA-MM-DD. */
export const hoyLocal = () => new Date(Date.now() - 4 * 3_600_000).toISOString().slice(0, 10);

/** Primer dia del mes (hace N meses) en La Paz como AAAA-MM-DD. */
export function inicioMesLocal(mesesAtras = 0) {
  const d = new Date(Date.now() - 4 * 3_600_000);
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - mesesAtras);
  return d.toISOString().slice(0, 10);
}

export function rango(desde?: string, hasta?: string, porDefecto?: { desde: string; hasta: string }) {
  const d = desde ?? porDefecto?.desde;
  const h = hasta ?? porDefecto?.hasta;
  const r = { desde: d ? inicioDia(d) : undefined, hasta: h ? finDia(h) : undefined };
  if (r.desde && r.hasta && r.desde > r.hasta) {
    throw new BadRequestException('"desde" no puede ser posterior a "hasta"');
  }
  return r;
}

export function aplicarRango<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  campo: string,
  r: { desde?: Date; hasta?: Date },
) {
  if (r.desde) qb.andWhere(`${campo} >= :desde`, { desde: r.desde });
  if (r.hasta) qb.andWhere(`${campo} <= :hasta`, { hasta: r.hasta });
  return qb;
}

export function formatoFechaHora(fecha: Date) {
  return fecha.toLocaleString('es-BO', {
    timeZone: ZONA_HORARIA, day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false,
  });
}
