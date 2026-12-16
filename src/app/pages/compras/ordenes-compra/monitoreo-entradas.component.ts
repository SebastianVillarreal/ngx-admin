import { Component, OnDestroy, TemplateRef } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { NbDialogRef, NbDialogService } from '@nebular/theme';
import { Subject } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';

import { ColumnaTabla } from '../../../@theme/components/tabla-datos/tabla-datos.component';
import { DetalleEntradaCompra, EntradaCompra, FiltroEntradas, OrdenesCompraService } from './ordenes-compra.service';

@Component({
  selector: 'ngx-monitoreo-entradas',
  templateUrl: './monitoreo-entradas.component.html',
  styleUrls: ['./ordenes-compra.component.scss'],
})
export class MonitoreoEntradasComponent implements OnDestroy {
  readonly filtro = new FormGroup({
    inicio: new FormControl('', { nonNullable: true, validators: Validators.required }),
    fin: new FormControl('', { nonNullable: true, validators: Validators.required }),
    tipo: new FormControl<0 | 1>(0, { nonNullable: true }),
  });
  readonly columnas: ColumnaTabla<EntradaCompra>[] = [
    { key: 'IdOrden', label: 'Folio' },
    { key: 'Proveedor', label: 'Proveedor' },
    { key: 'NumeroNota', label: 'OC' },
    { key: 'Estatus', label: 'Estatus', format: 'estatus' },
    { key: 'Porcentaje', label: 'Cumplimiento %' },
    { key: 'PorcentajeCantidad', label: 'Cumplimiento unidades %' },
    { key: 'Factura', label: 'Factura' },
    { key: 'Fecha', label: 'Fecha de recepción', format: 'fecha' },
  ];
  readonly columnasDetalle: ColumnaTabla<DetalleEntradaCompra>[] = [
    { key: 'OrdenCompra', label: 'OC' },
    { key: 'Codigo', label: 'Artículo' },
    { key: 'Descripcion', label: 'Descripción' },
    { key: 'UnidadMedida', label: 'Unidad de medida' },
    { key: 'CantidadEsperada', label: 'Cant. esperada' },
    { key: 'CantidadSurtida', label: 'Cant. surtida' },
    { key: 'Diferencia', label: 'Diferencia' },
    { key: 'DiferenciaStr', label: 'Tipo de diferencia' },
  ];
  items: EntradaCompra[] = [];
  detalle: DetalleEntradaCompra[] = [];
  cargando = false;
  cargandoDetalle = false;
  error = '';
  errorPeriodo = '';
  errorDetalle = '';
  consulta?: FiltroEntradas;
  private readonly destruir$ = new Subject<void>();
  private dialogo?: NbDialogRef<unknown>;

  constructor(private readonly ordenes: OrdenesCompraService, private readonly dialogos: NbDialogService) {}

  ngOnDestroy(): void {
    this.destruir$.next();
    this.destruir$.complete();
    this.dialogo?.close();
  }

  buscar(): void {
    if (this.cargando) {
      return;
    }
    this.filtro.markAllAsTouched();
    const consulta = this.filtro.getRawValue();
    this.errorPeriodo = '';
    if (this.filtro.invalid) {
      return;
    }
    if (consulta.inicio > consulta.fin) {
      this.errorPeriodo = 'La fecha final debe ser igual o posterior a la inicial.';
      return;
    }

    this.consulta = consulta;
    this.cargar();
  }

  cargar(): void {
    if (this.cargando || !this.consulta) {
      return;
    }
    this.cargando = true;
    this.error = '';
    this.ordenes.entradas(this.consulta).pipe(
      takeUntil(this.destruir$),
      finalize(() => { this.cargando = false; }),
    ).subscribe({
      next: (items) => { this.items = items; },
      error: (error) => {
        this.error = error?.error?.message || error?.message || 'No se pudieron cargar las entradas.';
      },
    });
  }

  verDetalle(folio: number, plantilla: TemplateRef<unknown>): void {
    this.detalle = [];
    this.errorDetalle = '';
    this.dialogo = this.dialogos.open(plantilla, { context: folio });
    this.cargarDetalle(folio);
  }

  cargarDetalle(folio: number): void {
    if (!this.dialogo || this.cargandoDetalle) {
      return;
    }
    this.cargandoDetalle = true;
    this.errorDetalle = '';
    this.ordenes.detalle(folio).pipe(
      takeUntil(this.dialogo.onClose),
      takeUntil(this.destruir$),
      finalize(() => { this.cargandoDetalle = false; }),
    ).subscribe({
      next: (detalle) => { this.detalle = detalle; },
      error: (error) => {
        this.errorDetalle = error?.error?.message || error?.message || 'No se pudo cargar el detalle.';
      },
    });
  }
}
