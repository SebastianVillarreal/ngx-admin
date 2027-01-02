import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnDestroy, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  NbAlertModule, NbButtonModule, NbCardModule, NbDialogRef, NbDialogService,
  NbIconModule, NbInputModule, NbSelectModule, NbTagModule,
} from '@nebular/theme';
import { Subject, Subscription } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';
import { ColumnaTabla, TablaDatosComponent } from '../../../@theme/components/tabla-datos/tabla-datos.component';
import { Insumo, InsumosService } from './insumos.service';

type FilaInsumo = Insumo & { Estatus: string };

@Component({
  standalone: true,
  selector: 'ngx-insumos',
  imports: [
    CommonModule, ReactiveFormsModule, TablaDatosComponent, NbCardModule, NbInputModule,
    NbSelectModule, NbButtonModule, NbAlertModule, NbIconModule, NbTagModule,
  ],
  templateUrl: './insumos.component.html',
  styleUrls: ['./insumos.component.scss'],
})
export class InsumosComponent implements OnInit, OnDestroy {
  @ViewChild('codigo', { static: true }) codigo: ElementRef<HTMLInputElement>;

  readonly form = new FormGroup({
    codigoArticulo: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/)] }),
    UnidadMedida: new FormControl<number>(null, Validators.required),
    FactorEmpaque: new FormControl<number>(null, Validators.required),
  });

  readonly columnas: ColumnaTabla<FilaInsumo>[] = [
    { key: 'Id', label: 'ID' },
    { key: 'CodigoArticulo', label: 'Código' },
    { key: 'Descripcion', label: 'Descripción' },
    { key: 'CostoEmpaque', label: 'Costo de empaque' },
    { key: 'FactorEmpaque', label: 'Factor de empaque' },
    { key: 'UnidadMedida', label: 'Unidad' },
    { key: 'CostoUnitario', label: 'Costo unitario' },
    { key: 'Estatus', label: 'Estatus' },
    { key: 'FechaRegistro', label: 'Fecha de registro', format: 'fecha' },
  ];

  items: FilaInsumo[] = [];
  cargando = false;
  guardando = false;
  intentoGuardar = false;
  readonly eliminando = new Set<number>();
  errorLista = '';
  errorRegistro = '';
  errorEliminacion = '';
  mensajeRegistro = '';
  mensajeEliminacion = '';
  private consulta?: Subscription;
  private dialogo?: NbDialogRef<Insumo>;
  private readonly fin = new Subject<void>();

  constructor(private servicio: InsumosService, private dialogos: NbDialogService) {}

  ngOnInit() {
    this.cargar();
    this.codigo.nativeElement.focus();
  }

  ngOnDestroy() {
    this.fin.next();
    this.fin.complete();
    this.dialogo?.close();
  }

  cargar() {
    this.consulta?.unsubscribe();
    this.cargando = true;
    this.errorLista = '';
    this.consulta = this.servicio.listar().pipe(
      takeUntil(this.fin), finalize(() => this.cargando = false),
    ).subscribe({
      next: datos => {
        this.items = datos.map(item => ({ ...item, Estatus: item.Activo ? 'Activo' : 'Inactivo' }));
      },
      error: () => this.errorLista = 'No se pudo cargar la lista de insumos.',
    });
  }

  guardar() {
    if (this.guardando) return;
    this.mensajeRegistro = this.errorRegistro = '';
    this.intentoGuardar = true;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const datos = this.form.getRawValue();
    this.guardando = true;
    this.form.disable();
    this.servicio.guardar({ ...datos, codigoArticulo: datos.codigoArticulo.trim() }).pipe(
      takeUntil(this.fin),
      finalize(() => {
        this.guardando = false;
        this.form.enable();
        if (this.mensajeRegistro) {
          this.codigo.nativeElement.focus();
          this.form.reset();
        }
      }),
    ).subscribe({
      next: mensaje => {
        this.mensajeRegistro = mensaje;
        this.intentoGuardar = false;
        this.cargar();
      },
      error: err => this.errorRegistro = err.error?.message || (err.status == null && err.message)
        || 'No se pudo guardar el insumo.',
    });
  }

  confirmarEliminacion(item: Insumo, plantilla: TemplateRef<Insumo>, evento: MouseEvent) {
    if (this.dialogo || this.eliminando.has(item.Id) || item.Id <= 0) return;
    // Completa la salida del campo activo antes de que Nebular enfoque el diálogo.
    if (evento.currentTarget instanceof HTMLElement) evento.currentTarget.focus();
    this.dialogo = this.dialogos.open(plantilla, { context: item, closeOnBackdropClick: false });
    this.dialogo.onClose.pipe(takeUntil(this.fin)).subscribe(confirmado => {
      this.dialogo = undefined;
      if (confirmado === true) this.eliminar(item);
    });
  }

  private eliminar(item: Insumo) {
    this.eliminando.add(item.Id);
    this.errorEliminacion = this.mensajeEliminacion = '';
    this.servicio.eliminar(item.Id).pipe(
      takeUntil(this.fin), finalize(() => this.eliminando.delete(item.Id)),
    ).subscribe({
      next: mensaje => {
        this.mensajeEliminacion = mensaje;
        this.cargar();
      },
      error: err => this.errorEliminacion = err.error?.message || (err.status == null && err.message)
        || 'No se pudo eliminar el insumo ' + item.CodigoArticulo + '.',
    });
  }
}
