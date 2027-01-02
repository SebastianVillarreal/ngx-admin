export const descuentos = ['D1', 'D2', 'D3', 'D4', 'D5'] as const;

export const tarifas = [
  { nombre: 'Público', margen: 'MargenPublico', precio: 'PrecioNormal', sugerido: 'PrecioNormalSugerido' },
  { nombre: 'Mayoreo', margen: 'MargenMayoreo', precio: 'PrecioMayoreo', sugerido: 'PrecioMayoreoSugerido' },
  {
    nombre: 'Mayoreo crédito', margen: 'MargenMayoreoCred',
    precio: 'PrecioMayoreoCred', sugerido: 'PrecioMayoreoCredSugerido',
  },
] as const;

export interface CambioCosteo {
  Id: number;
  CostoCaja: number;
  UnidadEmpaque: number;
  CostoAD: number;
  D1: number;
  D2: number;
  D3: number;
  D4: number;
  D5: number;
  CostoDD: number;
  PrecioNormal: number;
  PrecioMayoreo: number;
  PrecioMayoreoCred: number;
}

export interface RenglonCosteo extends CambioCosteo {
  Codigo: string;
  Descripcion: string;
  Iva: number;
  Ieps: number;
  MargenPublico: number;
  MargenMayoreo: number;
  MargenMayoreoCred: number;
  PrecioNormalSugerido: number;
  PrecioMayoreoSugerido: number;
  PrecioMayoreoCredSugerido: number;
}

export interface FilaCosteo extends RenglonCosteo {
  CostoNeto: number;
}

export function costoPieza(caja: number, unidades: number): number {
  return unidades > 0 ? caja / unidades : 0;
}

export function costoDescontado(pieza: number, porcentajes: number[]): number {
  const final = porcentajes.reduce((costo, d) => costo - costo * (d / 100), pieza);
  return Number(final.toFixed(2));
}

export function costoNeto(costo: number, iva: number, ieps: number): number {
  return costo * (1 + iva / 100 + ieps / 100);
}

export function evaluarPrecio(neto: number, objetivo: number, precio: number) {
  const sugerido = objetivo >= 100 ? 0 : neto / (1 - objetivo / 100);
  const real = precio > 0 ? (1 - neto / precio) * 100 : null;
  const diferencia = real === null ? null : Math.abs(real - objetivo);
  // Evita rechazar el límite de dos puntos por error de coma flotante.
  const valido = diferencia !== null && diferencia <= 2 + 1e-10;
  return { sugerido, real, diferencia, valido };
}

export function filaCosteo(row: RenglonCosteo): FilaCosteo {
  return {
    ...row,
    CostoAD: row.CostoCaja > 0 && row.UnidadEmpaque > 0
      ? costoPieza(row.CostoCaja, row.UnidadEmpaque) : row.CostoAD,
    CostoNeto: costoNeto(row.CostoDD, row.Iva, row.Ieps),
  };
}
