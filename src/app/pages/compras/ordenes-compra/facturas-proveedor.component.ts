import { Component, OnInit, OnDestroy, TemplateRef } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { NbDialogRef, NbDialogService } from '@nebular/theme';
import { Subject } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';

import { ProveedorItem, ProveedoresService } from '../proveedores/proveedores.service';
import { ColumnaTabla } from '../../../@theme/components/tabla-datos/tabla-datos.component';
import { FacturaProveedor, FiltroFacturas, OrdenesCompraService } from './ordenes-compra.service';

@Component({
  selector: 'ngx-facturas-proveedor',
  templateUrl: './facturas-proveedor.component.html',
  styleUrls: ['./ordenes-compra.component.scss'],
})
export class FacturasProveedorComponent implements OnInit, OnDestroy {
  readonly filtro = new FormGroup({
    inicio: new FormControl('', { nonNullable: true, validators: Validators.required }),
    fin: new FormControl('', { nonNullable: true, validators: Validators.required }),
    proveedor: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
  }, { validators: grupo => grupo.value.fin && grupo.value.inicio > grupo.value.fin ? { periodo: true } : null });

  readonly columnas: ColumnaTabla<FacturaProveedor>[] = [
    { key: 'Id', label: 'ID' },
    { key: 'IdProveedor', label: 'ID proveedor' },
    { key: 'NombreProveedor', label: 'Proveedor' },
    { key: 'Factura', label: 'Factura' },
    { key: 'Total', label: 'Total', format: 'moneda' },
    { key: 'Fecha', label: 'Fecha', format: 'fecha' },
    { key: 'FechaVencimiento', label: 'Vencimiento', format: 'fecha' },
    { key: 'Estatus', label: 'Estatus' },
  ];
  items: FacturaProveedor[] = [];
  proveedores: ProveedorItem[] = [];
  cargandoProveedores = false;
  errorProveedores = false;
  cargando = false;
  error = '';
  consulta?: FiltroFacturas;
  private readonly destruir$ = new Subject<void>();
  private dialogo?: NbDialogRef<unknown>;

  constructor(
    private readonly ordenes: OrdenesCompraService,
    private readonly catalogo: ProveedoresService,
    private readonly dialogos: NbDialogService,
  ) {}

  ngOnInit(): void {
    this.cargarProveedores();
  }

  cargarProveedores(): void {
    this.cargandoProveedores = true;
    this.errorProveedores = false;
    this.catalogo.obtenerProveedores().pipe(
      takeUntil(this.destruir$),
      finalize(() => { this.cargandoProveedores = false; }),
    ).subscribe({
      next: datos => {
        this.proveedores = datos.filter(p => p.Id > 0);
        this.filtro.controls.proveedor.setValue(this.proveedores[0]?.Id ?? null);
      },
      error: () => { this.errorProveedores = true; },
    });
  }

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
    const { inicio, fin, proveedor } = this.filtro.getRawValue();
    if (this.filtro.invalid || !proveedor || this.cargandoProveedores || this.errorProveedores) {
      return;
    }
    this.consulta = { inicio, fin, proveedor };
    this.cargar();
  }

  cargar(): void {
    if (this.cargando || !this.consulta) {
      return;
    }
    this.cargando = true;
    this.error = '';
    this.items = [];
    this.ordenes.obtenerFacturas(this.consulta).pipe(
      takeUntil(this.destruir$),
      finalize(() => { this.cargando = false; }),
    ).subscribe({
      next: (items) => { this.items = items; },
      error: (error) => {
        this.error = error?.error?.message || error?.message || 'No se pudieron cargar las facturas.';
      },
    });
  }

  verDetalle(factura: FacturaProveedor, plantilla: TemplateRef<unknown>): void {
    this.dialogo = this.dialogos.open(plantilla, { context: factura });
  }
}
