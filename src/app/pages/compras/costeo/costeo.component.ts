import { Component, OnDestroy, OnInit, TemplateRef } from '@angular/core';
import { FormBuilder, FormControl, Validators } from '@angular/forms';
import { NbDialogRef, NbDialogService } from '@nebular/theme';
import { merge, Subject } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';
import { ColumnaTabla } from '../../../@theme/components/tabla-datos/tabla-datos.component';
import { ProveedorItem, ProveedoresService } from '../proveedores/proveedores.service';
import { costoDescontado, costoNeto, costoPieza, descuentos, evaluarPrecio, FilaCosteo, tarifas } from './costeo';
import { CosteoService, ListaCosteo } from './costeo.service';

const importe = () => new FormControl<number>(0, [Validators.required, Validators.min(0)]);
const positivo = () => new FormControl<number>(0, [Validators.required, c => c.value > 0 ? null : { positivo: true }]);
const descuento = () => new FormControl<number>(0, [Validators.required, Validators.min(0), Validators.max(100)]);

@Component({
  selector: 'ngx-costeo',
  templateUrl: './costeo.component.html',
  styleUrls: ['./costeo.component.scss'],
})
export class CosteoComponent implements OnInit, OnDestroy {
  readonly filtro = this.fb.group({
    proveedor: new FormControl<number>(null, [Validators.required, Validators.min(1)]),
    folio: new FormControl<number>(null, [Validators.required, Validators.min(1), Validators.pattern(/^\d+$/)]),
  });
  readonly fecha = new FormControl('', Validators.required);
  readonly descuentos = descuentos;
  readonly tarifas = tarifas;
  readonly edicion = this.fb.group({
    CostoCaja: importe(), UnidadEmpaque: positivo(),
    D1: descuento(), D2: descuento(), D3: descuento(), D4: descuento(), D5: descuento(),
    CostoDD: importe(), PrecioNormal: positivo(), PrecioMayoreo: positivo(), PrecioMayoreoCred: positivo(),
  }, { validators: () => this.fila && this.precios.some(p => !p.valido) ? { margen: true } : null });
  readonly columnas: ColumnaTabla<FilaCosteo>[] = [
    { key: 'Codigo', label: 'Código' },
    { key: 'Descripcion', label: 'Descripción' },
    { key: 'CostoCaja', label: 'Costo caja', format: 'moneda' },
    { key: 'UnidadEmpaque', label: 'Unidades por empaque' },
    { key: 'CostoAD', label: 'Costo pieza', format: 'moneda' },
    ...descuentos.map((key, i) => ({ key, label: 'Desc. ' + (i + 1) + ' (%)' })),
    { key: 'CostoDD', label: 'Costo con descuento', format: 'moneda' },
    { key: 'Ieps', label: 'IEPS (%)' },
    { key: 'Iva', label: 'IVA (%)' },
    { key: 'CostoNeto', label: 'Costo neto', format: 'moneda' },
  ];
  proveedores: ProveedorItem[] = [];
  items: FilaCosteo[] = [];
  consulta?: ListaCosteo;
  fila?: FilaCosteo;
  cargandoProveedores = false;
  cargando = false;
  guardando = false;
  programando = false;
  errorProveedores = '';
  errorLista = '';
  errorEdicion = '';
  errorPrograma = '';
  mensaje = '';
  private dialogo?: NbDialogRef<unknown>;
  private readonly fin = new Subject<void>();

  constructor(private fb: FormBuilder, private servicio: CosteoService,
              private catalogo: ProveedoresService, private dialogos: NbDialogService) {
    for (const t of tarifas) {
      this.columnas.push(
        { key: t.margen, label: 'Margen ' + t.nombre + ' (%)' },
        { key: t.sugerido, label: 'Sugerido ' + t.nombre, format: 'moneda' },
        { key: t.precio, label: 'Precio ' + t.nombre, format: 'moneda' },
      );
    }
  }

  ngOnInit() {
    this.cargarProveedores();
    const c = this.edicion.controls;
    merge(c.CostoCaja.valueChanges, c.UnidadEmpaque.valueChanges, ...descuentos.map(k => c[k].valueChanges))
      .pipe(takeUntil(this.fin)).subscribe(() => {
        const pieza = costoPieza(c.CostoCaja.value, c.UnidadEmpaque.value);
        c.CostoDD.setValue(costoDescontado(pieza, descuentos.map(k => c[k].value)), { emitEvent: false });
      });
  }

  ngOnDestroy() {
    this.fin.next();
    this.fin.complete();
    this.dialogo?.close();
  }

  cargarProveedores() {
    if (this.cargandoProveedores) return;
    this.cargandoProveedores = true;
    this.errorProveedores = '';
    this.catalogo.obtenerProveedores().pipe(
      takeUntil(this.fin), finalize(() => this.cargandoProveedores = false),
    ).subscribe({
      next: datos => {
        this.proveedores = datos.filter(p => p.Id > 0);
        if (!this.proveedores.length) this.errorProveedores = 'No hay proveedores disponibles.';
      },
      error: () => this.errorProveedores = 'No se pudieron cargar los proveedores.',
    });
  }

  get proveedor() {
    return this.proveedores.find(p => p.Id === this.filtro.controls.proveedor.value);
  }

  buscar() {
    this.filtro.markAllAsTouched();
    if (this.filtro.invalid || !this.proveedor || this.cargando || this.programando) return;
    this.consulta = this.filtro.getRawValue();
    this.mensaje = this.errorPrograma = '';
    this.actualizar();
  }

  actualizar() {
    if (!this.consulta || this.cargando || this.guardando) return;
    this.cargando = true;
    this.errorLista = '';
    this.servicio.consultar(this.consulta).pipe(
      takeUntil(this.fin), finalize(() => this.cargando = false),
    ).subscribe({
      next: datos => this.items = datos,
      error: () => {
        this.items = [];
        this.errorLista = 'No se pudo consultar la lista de costeo.';
      },
    });
  }

  get pieza() {
    const c = this.edicion.controls;
    return costoPieza(c.CostoCaja.value, c.UnidadEmpaque.value);
  }

  get neto() {
    return costoNeto(this.edicion.controls.CostoDD.value, this.fila.Iva, this.fila.Ieps);
  }

  get precios() {
    return tarifas.map(t => evaluarPrecio(this.neto, this.fila[t.margen], this.edicion.controls[t.precio].value));
  }

  editar(row: FilaCosteo, template: TemplateRef<unknown>) {
    if (this.dialogo || this.cargando || this.programando) return;
    this.fila = row;
    this.edicion.reset(row, { emitEvent: false });
    this.errorEdicion = this.mensaje = '';
    this.abrir(template);
  }

  private abrir(template: TemplateRef<unknown>) {
    this.dialogo = this.dialogos.open(template, { closeOnBackdropClick: false, closeOnEsc: false });
    this.dialogo.onClose.subscribe(() => {
      this.dialogo = undefined;
      this.fila = undefined;
    });
  }

  guardar() {
    this.edicion.markAllAsTouched();
    if (!this.fila || this.guardando || this.edicion.invalid) return;
    this.guardando = true;
    this.errorEdicion = '';
    this.servicio.guardar({ Id: this.fila.Id, CostoAD: this.pieza, ...this.edicion.getRawValue() }).pipe(
      takeUntil(this.fin), finalize(() => this.guardando = false),
    ).subscribe({
      next: () => {
        this.dialogo.close();
        this.mensaje = 'Renglón actualizado.';
        this.guardando = false;
        this.actualizar();
      },
      error: () => this.errorEdicion = 'No se pudo guardar el renglón. Revisa los valores e intenta de nuevo.',
    });
  }

  confirmar(template: TemplateRef<unknown>) {
    this.filtro.markAllAsTouched();
    this.fecha.markAsTouched();
    if (this.dialogo || this.filtro.invalid || this.fecha.invalid || !this.proveedor || this.cargando) return;
    this.errorPrograma = this.mensaje = '';
    this.abrir(template);
  }

  programar() {
    if (!this.dialogo || this.fila || this.programando || this.filtro.invalid || this.fecha.invalid) return;
    this.programando = true;
    this.errorPrograma = '';
    this.servicio.programar(this.filtro.getRawValue(), this.fecha.value).pipe(
      takeUntil(this.fin), finalize(() => this.programando = false),
    ).subscribe({
      next: resultado => {
        this.mensaje = 'Folio programado. ' + resultado;
        this.dialogo.close();
      },
      error: () => this.errorPrograma = 'No se pudo confirmar la programación. Verifica el folio antes de reintentar.',
    });
  }
}
