import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { finalize } from 'rxjs/operators';

import { BancoSinErp, BancosService, SpeiConciliacion } from './bancos.service';
import { ColumnaTabla } from '../../@theme/components/tabla-datos/tabla-datos.component';

@Component({
  selector: 'ngx-conciliacion-spei',
  templateUrl: './conciliacion-spei.component.html',
  styleUrls: ['./conciliacion.component.scss'],
})
export class ConciliacionSpeiComponent implements OnInit, OnDestroy {
  readonly columnasSpei: ColumnaTabla<SpeiConciliacion>[] = [
    { key: 'Sucursal', label: 'Sucursal' },
    { key: 'IdSpei', label: 'Id SPEI' },
    { key: 'IdMovimientoBanco', label: 'Id movimiento banco' },
    { key: 'FechaPago', label: 'Fecha de pago' },
    { key: 'NumeroSpei', label: 'Número SPEI' },
    { key: 'FolioStr', label: 'Folio' },
    { key: 'ReferenciaSpei', label: 'Referencia SPEI' },
    { key: 'TotalPagado', label: 'Total pagado', format: 'moneda' },
    { key: 'FechaMovimiento', label: 'Fecha movimiento' },
    { key: 'ReferenciaBanco', label: 'Referencia banco' },
    { key: 'ImporteBanco', label: 'Importe banco', format: 'moneda' },
    { key: 'DescripcionBanco', label: 'Descripción banco' },
    { key: 'CuentaBanco', label: 'Cuenta banco' },
    { key: 'CargoAbono', label: 'Cargo/abono' },
    { key: 'Diferencia', label: 'Diferencia', format: 'moneda' },
    { key: 'ReferenciaCoincide', label: 'Coincide referencia', format: 'coincide' },
    { key: 'ImporteCoincide', label: 'Coincide importe', format: 'coincide' },
    { key: 'EstatusConciliacion', label: 'Estatus', format: 'estatus' },
  ];

  readonly columnasSinErp: ColumnaTabla<BancoSinErp>[] = [
    { key: 'IdMovimientoBanco', label: 'Id movimiento banco' },
    { key: 'FechaMovimiento', label: 'Fecha movimiento' },
    { key: 'ReferenciaBanco', label: 'Referencia banco' },
    { key: 'ImporteBanco', label: 'Importe banco', format: 'moneda' },
    { key: 'Descripcion', label: 'Descripción' },
    { key: 'Cuenta', label: 'Cuenta' },
    { key: 'CargoAbono', label: 'Cargo/abono' },
    { key: 'Estatus', label: 'Estatus', format: 'estatus' },
  ];

  readonly moneda = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
  readonly entero = new Intl.NumberFormat('es-MX');
  fechaInicial = '';
  fechaFinal = '';
  loading = false;
  error = '';
  errorFechas = '';
  speis: SpeiConciliacion[] = [];
  bancoSinErp: BancoSinErp[] = [];
  resumen = this.calcularResumen();
  private consulta?: Subscription;

  constructor(private readonly bancos: BancosService) {}

  ngOnInit(): void {
    const hoy = new Date();
    const mes = hoy.getFullYear() + '-' + String(hoy.getMonth() + 1).padStart(2, '0');
    this.fechaInicial = mes + '-01';
    this.fechaFinal = mes + '-' + String(hoy.getDate()).padStart(2, '0');
    this.buscar();
  }

  ngOnDestroy(): void {
    this.consulta?.unsubscribe();
  }

  buscar(): void {
    if (this.loading) {
      return;
    }
    this.errorFechas = '';
    if (!this.fechaInicial || !this.fechaFinal) {
      this.errorFechas = 'Captura las dos fechas.';
      return;
    }
    if (this.fechaInicial > this.fechaFinal) {
      this.errorFechas = 'La fecha inicial no puede ser mayor a la fecha final.';
      return;
    }

    this.loading = true;
    this.error = '';
    this.consulta = this.bancos.consultarSpei(this.fechaInicial, this.fechaFinal).pipe(
      finalize(() => { this.loading = false; }),
    ).subscribe({
      next: data => {
        this.speis = data.Conciliacion ?? [];
        this.bancoSinErp = data.SpeiBancoNoExisteEnErp ?? [];
        this.resumen = this.calcularResumen();
      },
      error: error => {
        this.error = error instanceof Error ? error.message : 'Error al consultar la conciliación SPEI.';
      },
    });
  }

  private calcularResumen() {
    const totales = { TotalPagado: 0, ImporteBanco: 0, Diferencia: 0 };
    let conciliados = 0;
    let importeConciliados = 0;
    let importeSinBanco = 0;
    for (const spei of this.speis) {
      const pagado = Number(spei.TotalPagado || 0);
      totales.TotalPagado += pagado;
      totales.ImporteBanco += Number(spei.ImporteBanco || 0);
      totales.Diferencia += Number(spei.Diferencia || 0);
      if (spei.EstatusConciliacion?.toUpperCase() === 'CONCILIADO') {
        conciliados++;
        importeConciliados += pagado;
      } else {
        importeSinBanco += pagado;
      }
    }
    const totalesSinErp = {
      ImporteBanco: this.bancoSinErp.reduce((total, movimiento) => total + Number(movimiento.ImporteBanco || 0), 0),
    };
    return { conciliados, importeConciliados, importeSinBanco, totales, totalesSinErp };
  }
}
