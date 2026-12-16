import {
  ChangeDetectorRef, Component, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges, TemplateRef,
} from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { NbDialogRef, NbDialogService } from '@nebular/theme';
import { Observable, Subject, Subscription } from 'rxjs';
import { finalize, switchMap, takeUntil } from 'rxjs/operators';

import { ColumnaTabla } from '../../../@theme/components/tabla-datos/tabla-datos.component';
import {
  AutocompleteArticuloOption, ExistenciaArticulo, InventariosService,
} from '../../inventarios/inventarios.service';
import {
  CotizacionResumen, CotizacionesService, DescuentoRenglonCotizacion, DetalleCotizacionItem,
  ESTATUS_COTIZACION_CREADA,
} from './cotizaciones.service';

type CampoCantidad = 'Cantidad' | 'CantidadSinCargo';
const cantidadValida = [Validators.required, Validators.min(0.01), Validators.max(99999999.99),
  Validators.pattern(/^\d+(?:\.\d{1,2})?$/)];

@Component({
  selector: 'ngx-cotizacion-renglones',
  templateUrl: './cotizacion-renglones.component.html',
  styleUrls: ['./cotizacion-renglones.component.scss'],
})
export class CotizacionRenglonesComponent implements OnChanges, OnDestroy {
  @Input() cotizacion!: CotizacionResumen;
  @Input() items: DetalleCotizacionItem[] = [];
  @Input() loading = false;
  @Input() error = '';
  @Output() actualizar = new EventEmitter<void>();
  @Output() guardandoChange = new EventEmitter<boolean>();
  @Output() estatusChange = new EventEmitter<number>();

  readonly columnas: ColumnaTabla<DetalleCotizacionItem>[] = [
    { key: 'Codigo', label: 'Código' },
    { key: 'Descripcion', label: 'Descripción' },
    { key: 'Cantidad', label: 'Cantidad' },
    { key: 'CantidadSinCargo', label: 'Sin cargo' },
    { key: 'PorcentajeDescuento', label: 'Descuentos' },
    { key: 'Costo', label: 'Costo', format: 'moneda' },
    { key: 'CostoConDescuento', label: 'Costo con descuento', format: 'moneda' },
    { key: 'Total', label: 'Total', format: 'moneda' },
  ];
  readonly columnasDescuento: ColumnaTabla<DescuentoRenglonCotizacion>[] = [
    { key: 'Id', label: 'ID' },
    { key: 'Consecutivo', label: 'Consecutivo' },
    { key: 'PorcentajeDescuento', label: 'Descuento %' },
    { key: 'Costo', label: 'Costo', format: 'moneda' },
    { key: 'Fecha', label: 'Fecha', format: 'fecha' },
  ];

  readonly busqueda = new FormControl('', { nonNullable: true });
  readonly alta = new FormGroup({
    cantidad: new FormControl<number | null>(null, cantidadValida),
    costo: new FormControl<number | null>(null, [Validators.required, Validators.min(0.0001)]),
  });
  readonly porcentaje = new FormControl<number | null>(null, [...cantidadValida, Validators.max(100)]);

  opciones: AutocompleteArticuloOption[] = [];
  articulo?: ExistenciaArticulo;
  consultaArticulo = false;
  guardando = false;
  mensajeArticulo = '';
  mensajeOperacion = '';
  errorOperacion = '';
  renglonesDescuento: DescuentoRenglonCotizacion[] = [];
  renglonDescuento?: DetalleCotizacionItem;
  cargandoDescuentos = false;
  errorDescuentos = '';
  errorRegistroDescuento = '';
  quitarRenglon?: DetalleCotizacionItem;
  quitarDescuento?: DescuentoRenglonCotizacion;
  private consultaSub?: Subscription;
  private descuentosSub?: Subscription;
  private dialogoDescuentos?: NbDialogRef<unknown>;
  private readonly destruir$ = new Subject<void>();

  constructor(
    private readonly cotizaciones: CotizacionesService,
    private readonly inventarios: InventariosService,
    private readonly dialogos: NbDialogService,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  get editable(): boolean {
    return this.cotizacion?.Estatus === ESTATUS_COTIZACION_CREADA;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes.cotizacion && changes.cotizacion.previousValue?.Id !== this.cotizacion.Id) {
      this.consultaSub?.unsubscribe();
      this.dialogoDescuentos?.close();
      this.limpiarAlta();
      this.quitarRenglon = undefined;
      this.errorOperacion = '';
      this.mensajeOperacion = '';
    }
  }

  ngOnDestroy(): void {
    this.destruir$.next();
    this.destruir$.complete();
    this.dialogoDescuentos?.close();
  }

  buscarArticulo(): void {
    const termino = this.busqueda.value.trim();
    if (!this.editable || this.guardando || this.consultaArticulo || !termino) {
      return;
    }
    this.opciones = [];
    this.articulo = undefined;
    this.alta.reset();
    this.mensajeArticulo = '';
    this.consultaArticulo = true;
    this.consultaSub = this.inventarios.autocompleteArticulos(termino).pipe(
      takeUntil(this.destruir$),
      finalize(() => {
        this.consultaArticulo = false;
        this.cdr.markForCheck();
      }),
    ).subscribe({
      next: (opciones) => {
        const codigo = opciones.find(opcion => opcion.value.trim().toLowerCase() === termino.toLowerCase())?.value;
        if (codigo || !opciones.length) {
          this.consultarArticulo(codigo ?? termino);
        } else {
          this.opciones = opciones;
        }
      },
      error: () => { this.mensajeArticulo = 'No se pudo buscar el artículo. Intenta de nuevo.'; },
    });
  }

  consultarArticulo(codigo: string): void {
    if (!codigo?.trim()) {
      return;
    }
    this.consultaSub?.unsubscribe();
    this.consultaArticulo = true;
    this.mensajeArticulo = '';
    this.articulo = undefined;
    this.alta.reset();
    this.consultaSub = this.inventarios.obtenerExistenciaArticulo(codigo.trim(), String(this.cotizacion.IdSucursal)).pipe(
      takeUntil(this.destruir$),
      finalize(() => {
        this.consultaArticulo = false;
        this.cdr.markForCheck();
      }),
    ).subscribe({
      next: (articulo) => {
        if (!articulo?.Codigo?.trim()) {
          this.mensajeArticulo = 'No se encontró el artículo en la sucursal de la cotización.';
          return;
        }
        this.articulo = articulo;
        this.alta.controls.costo.setValue(Number(articulo.Costo) || null);
      },
      error: () => { this.mensajeArticulo = 'No se pudo consultar el costo del artículo.'; },
    });
  }

  agregarRenglon(): void {
    this.alta.markAllAsTouched();
    const { cantidad, costo } = this.alta.getRawValue();
    if (this.alta.invalid || !this.articulo || cantidad == null || costo == null) {
      return;
    }
    const articulo = this.articulo;
    this.guardar(() => this.cotizaciones.insertarDetalleCotizacion({
      IdCotizacion: String(this.cotizacion.Id),
      Codigo: articulo.Codigo.trim(),
      Cantidad: String(cantidad),
      Costo: String(costo),
    }), () => this.limpiarAlta());
  }

  cambiarCantidad(item: DetalleCotizacionItem, campo: CampoCantidad, input: HTMLInputElement): void {
    const valor = input.valueAsNumber;
    const valido = input.validity.valid && Number.isFinite(valor) && valor > 0;
    const previo = item[campo] ?? 0;
    input.value = String(previo);
    if (valor === previo) {
      return;
    }
    if (!valido) {
      this.mensajeOperacion = '';
      this.errorOperacion = 'Captura una cantidad mayor que cero con hasta dos decimales.';
      return;
    }

    this.guardar(() => campo === 'Cantidad'
      ? this.cotizaciones.actualizarCantidad(item.Id, valor)
      : this.cotizaciones.actualizarCantidadSinCargo(item.Id, valor));
  }

  confirmarEliminarRenglon(item: DetalleCotizacionItem): void {
    this.guardar(() => this.cotizaciones.eliminarRenglon(item.Id), () => { this.quitarRenglon = undefined; });
  }

  abrirDescuentos(item: DetalleCotizacionItem, plantilla: TemplateRef<unknown>): void {
    if (!this.editable || this.guardando) {
      return;
    }
    this.renglonDescuento = item;
    this.renglonesDescuento = [];
    this.porcentaje.reset();
    this.quitarDescuento = undefined;
    this.errorRegistroDescuento = '';
    this.dialogoDescuentos = this.dialogos.open(plantilla, { closeOnBackdropClick: false, closeOnEsc: false });
    this.dialogoDescuentos.onClose.pipe(takeUntil(this.destruir$)).subscribe(() => {
      this.descuentosSub?.unsubscribe();
      this.renglonDescuento = undefined;
      this.dialogoDescuentos = undefined;
    });
    this.cargarDescuentos();
  }

  cargarDescuentos(): void {
    if (!this.renglonDescuento) {
      return;
    }
    this.descuentosSub?.unsubscribe();
    this.cargandoDescuentos = true;
    this.errorDescuentos = '';
    this.descuentosSub = this.cotizaciones.obtenerDescuentos(this.renglonDescuento.Id).pipe(
      takeUntil(this.destruir$),
      finalize(() => {
        this.cargandoDescuentos = false;
        this.cdr.markForCheck();
      }),
    ).subscribe({
      next: (items) => { this.renglonesDescuento = items; },
      error: (error) => { this.errorDescuentos = this.mensaje(error, 'No se pudieron cargar los descuentos.'); },
    });
  }

  agregarDescuento(): void {
    this.porcentaje.markAsTouched();
    const valor = this.porcentaje.value;
    const id = this.renglonDescuento?.Id;
    if (!id || valor == null || this.porcentaje.invalid || this.cargandoDescuentos || this.errorDescuentos) {
      return;
    }
    this.guardar(() => this.cotizaciones.agregarDescuento(id, valor), () => {
      this.porcentaje.reset();
      this.cargarDescuentos();
    });
  }

  confirmarEliminarDescuento(descuento: DescuentoRenglonCotizacion): void {
    this.guardar(() => this.cotizaciones.eliminarDescuento(descuento.Id), () => {
      this.quitarDescuento = undefined;
      this.cargarDescuentos();
    });
  }

  private guardar(operacion: () => Observable<unknown>, alTerminar?: () => void): void {
    if (!this.editable || this.guardando || this.loading) {
      return;
    }
    this.guardando = true;
    this.guardandoChange.emit(true);
    this.errorOperacion = '';
    this.errorRegistroDescuento = '';
    this.mensajeOperacion = '';
    this.alta.disable();
    this.cotizaciones.obtenerEstatusCotizacion(this.cotizacion.Id).pipe(
      switchMap((estatus) => {
        if (estatus !== ESTATUS_COTIZACION_CREADA) {
          this.estatusChange.emit(estatus);
          this.dialogoDescuentos?.close();
          throw new Error('La cotización cambió de estado. Solo se pueden editar renglones de una cotización creada.');
        }
        return operacion();
      }),
      takeUntil(this.destruir$),
      finalize(() => {
        this.alta.enable();
        this.guardando = false;
        this.guardandoChange.emit(false);
        this.cdr.markForCheck();
      }),
    ).subscribe({
      next: () => {
        alTerminar?.();
        this.mensajeOperacion = 'Cambio enviado. Se consultarán los importes actualizados.';
        this.actualizar.emit();
      },
      error: (error) => {
        const mensaje = this.mensaje(error, 'No se pudo guardar el cambio.');
        if (this.dialogoDescuentos) {
          this.errorRegistroDescuento = mensaje;
        } else {
          this.errorOperacion = mensaje;
        }
      },
    });
  }

  private limpiarAlta(): void {
    this.busqueda.reset();
    this.alta.reset();
    this.opciones = [];
    this.articulo = undefined;
    this.mensajeArticulo = '';
  }

  private mensaje(error: { message?: string; error?: { message?: string } }, respaldo: string): string {
    return error?.error?.message || error?.message || respaldo;
  }
}
