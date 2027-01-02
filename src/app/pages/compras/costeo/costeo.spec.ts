import { costoDescontado, costoNeto, costoPieza, evaluarPrecio } from './costeo';

describe('Costeo de compras', () => {
  it('divide por las unidades y aplica los cinco descuentos sucesivamente', () => {
    expect(costoPieza(100, 3)).toBeCloseTo(33.333333, 5);
    expect(costoDescontado(100, [10, 20, 5, 10, 5])).toBe(58.48);
    expect(costoDescontado(100 / 3, [10, 10, 0, 0, 0])).toBe(27);
  });

  it('aplica IVA e IEPS sobre la misma base', () => {
    expect(costoNeto(100, 16, 8)).toBeCloseTo(124, 8);
  });

  it('calcula el sugerido y acepta ambos límites de la tolerancia', () => {
    expect(evaluarPrecio(80, 20, 100).sugerido).toBe(100);
    expect(evaluarPrecio(80, 18, 100).valido).toBe(true);
    expect(evaluarPrecio(80, 22, 100).valido).toBe(true);
    expect(evaluarPrecio(80, 22.01, 100).valido).toBe(false);
  });

  it('evita divisiones por cero y rechaza precios no positivos', () => {
    expect(costoPieza(100, 0)).toBe(0);
    expect(evaluarPrecio(80, 100, 100).sugerido).toBe(0);
    expect(evaluarPrecio(80, 20, 0).valido).toBe(false);
    expect(evaluarPrecio(80, 20, -1).valido).toBe(false);
  });
});
