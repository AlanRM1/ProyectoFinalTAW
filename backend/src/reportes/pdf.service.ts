import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import PDFDocument from 'pdfkit';
import { formatoFechaHora } from '../common/utils/fechas.js';

export type Doc = InstanceType<typeof PDFDocument>;
export type Celda = string | { texto: string; color?: string };
export interface Columna { titulo: string; ancho: number; alinear?: 'left' | 'right' | 'center' }

export const bs = (n: number) => `Bs ${Number(n).toFixed(2)}`;

@Injectable()
export class PdfService {
  constructor(private readonly config: ConfigService) {}

  get negocio(): string {
    return this.config.get<string>('NEGOCIO_NOMBRE', 'Papelería');
  }

  /** Crea el PDF en memoria y devuelve el Buffer. */
  generar(
    dibujar: (doc: Doc) => void,
    opciones: { size?: [number, number] | 'A4'; margen?: number; paginar?: boolean } = {},
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: opciones.size ?? 'A4', margin: opciones.margen ?? 32, bufferPages: true });
      const partes: Buffer[] = [];
      doc.on('data', (c: Buffer) => partes.push(c));
      doc.on('end', () => resolve(Buffer.concat(partes)));
      doc.on('error', reject);
      try {
        dibujar(doc);
        if (opciones.paginar !== false) this.numerarPaginas(doc);
      } catch (e) {
        reject(e);
      }
      doc.end();
    });
  }

  encabezado(doc: Doc, titulo: string, subtitulo?: string) {
    doc.font('Helvetica-Bold').fontSize(16).fillColor('#1f2a44').text(this.negocio);
    doc.font('Helvetica-Bold').fontSize(13).fillColor('#000').text(titulo);
    if (subtitulo) doc.font('Helvetica').fontSize(9).fillColor('#555').text(subtitulo);
    doc.font('Helvetica').fontSize(8).fillColor('#777').text(`Generado: ${formatoFechaHora(new Date())}`);
    doc.fillColor('#000').moveDown(0.8);
  }

  tabla(doc: Doc, columnas: Columna[], filas: Celda[][]) {
    const x0 = doc.page.margins.left;
    const ancho = columnas.reduce((s, c) => s + c.ancho, 0);
    const limite = () => doc.page.height - doc.page.margins.bottom - 4;

    const cabecera = () => {
      const y = doc.y;
      doc.rect(x0, y, ancho, 18).fill('#e8eaf0');
      doc.fillColor('#000').font('Helvetica-Bold').fontSize(9);
      let x = x0;
      for (const c of columnas) {
        doc.text(c.titulo, x + 4, y + 5, { width: c.ancho - 8, align: c.alinear ?? 'left', lineBreak: false });
        x += c.ancho;
      }
      doc.y = y + 20;
      doc.font('Helvetica').fontSize(9);
    };

    cabecera();
    for (const fila of filas) {
      if (doc.y + 16 > limite()) {
        doc.addPage();
        cabecera();
      }
      const y = doc.y;
      let x = x0;
      fila.forEach((celda, i) => {
        const c = columnas[i];
        const texto = typeof celda === 'string' ? celda : celda.texto;
        const color = typeof celda === 'string' ? '#000' : (celda.color ?? '#000');
        doc.fillColor(color).text(texto, x + 4, y + 3, { width: c.ancho - 8, align: c.alinear ?? 'left', lineBreak: false, ellipsis: true });
        x += c.ancho;
      });
      doc.fillColor('#000').lineWidth(0.3).strokeColor('#cccccc').moveTo(x0, y + 15).lineTo(x0 + ancho, y + 15).stroke();
      doc.y = y + 16;
    }
    doc.x = x0;
  }

  /** Linea de total alineada a la derecha, con salto de pagina si hace falta. */
  total(doc: Doc, etiqueta: string, valor: string) {
    if (doc.y + 24 > doc.page.height - doc.page.margins.bottom) doc.addPage();
    doc.moveDown(0.5).font('Helvetica-Bold').fontSize(10).fillColor('#000');
    doc.text(`${etiqueta}: ${valor}`, doc.page.margins.left, doc.y, {
      width: doc.page.width - doc.page.margins.left - doc.page.margins.right, align: 'right',
    });
  }

  private numerarPaginas(doc: Doc) {
    const { count } = doc.bufferedPageRange();
    for (let i = 0; i < count; i++) {
      doc.switchToPage(i);
      const margenInferior = doc.page.margins.bottom;
      doc.page.margins.bottom = 0; // evita que el pie provoque una pagina nueva
      doc.font('Helvetica').fontSize(8).fillColor('#777')
        .text(`Página ${i + 1} de ${count}`, 0, doc.page.height - 22, { align: 'center', width: doc.page.width });
      doc.page.margins.bottom = margenInferior;
    }
  }
}
