import { DatosNotaPdf } from './fondos.service';

export async function descargarNotaSellOut(folio: number, datos: DatosNotaPdf): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF();
  const moneda = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
  const devolucion = datos.cabecera.Concepto === 'Devolucion de Mercancia';
  const margen = 14;
  const limite = pdf.internal.pageSize.getHeight() - margen;
  let y = margen;

  const encabezado = () => {
    pdf.setFontSize(15).text('Nota de cargo · Folio ' + folio, margen, y);
    y += 9;
    pdf.setFontSize(10);
  };
  const linea = (texto: string) => {
    for (const renglon of pdf.splitTextToSize(texto, 182) as string[]) {
      if (y + 5 > limite) {
        pdf.addPage();
        y = margen;
        encabezado();
      }
      pdf.text(renglon, margen, y);
      y += 5;
    }
  };

  encabezado();
  linea('Proveedor: ' + (datos.cabecera.Proveedor || ''));
  linea('Factura: ' + (datos.cabecera.Factura || ''));
  linea('Concepto: ' + (datos.cabecera.Concepto || ''));
  linea('Fecha: ' + (datos.cabecera.Fecha || '') + ' · Usuario: ' + (datos.cabecera.Usuario || ''));

  const cabeceraTabla = () => {
    pdf.setFont('helvetica', 'bold');
    pdf.text('Id', 14, y);
    pdf.text('Código / Descripción', 31, y);
    pdf.text('Cant.', 138, y, { align: 'right' });
    pdf.text(devolucion ? 'Precio factura' : 'Diferencia', 168, y, { align: 'right' });
    pdf.text('Total', 196, y, { align: 'right' });
    pdf.setFont('helvetica', 'normal');
    y += 6;
  };
  y += 4;
  cabeceraTabla();
  for (const item of datos.renglones) {
    const descripcion = pdf.splitTextToSize([item.Codigo, item.Descripcion].filter(Boolean).join(' · '), 95) as string[];
    if (y + Math.max(1, Math.min(descripcion.length, 5)) * 5 > limite) {
      pdf.addPage();
      y = margen;
      encabezado();
      cabeceraTabla();
    }
    pdf.text(String(item.Id), 14, y);
    pdf.text(String(item.Cantidad), 138, y, { align: 'right' });
    pdf.text(moneda.format(devolucion ? item.PrecioFactura : item.Diferencia), 168, y, { align: 'right' });
    pdf.text(moneda.format(item.TotalRenglon), 196, y, { align: 'right' });
    for (const renglon of descripcion.length ? descripcion : ['']) {
      if (y + 5 > limite) {
        pdf.addPage();
        y = margen;
        encabezado();
        cabeceraTabla();
      }
      pdf.text(renglon, 31, y);
      y += 5;
    }
  }

  y += 5;
  for (const total of datos.totales) {
    linea('Subtotal ' + moneda.format(total.SubTotal) + ' · IVA ' + moneda.format(total.Iva)
      + ' · IEPS ' + moneda.format(total.Ieps) + ' · Total ' + moneda.format(total.Total));
  }
  pdf.save('nota-cargo-' + folio + '.pdf');
}
