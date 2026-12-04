import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { NbDialogRef } from '@nebular/theme';
import { forkJoin, Subject, Subscription } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { ArticuloDetalle, ArticulosService, DepartamentoDto, FamiliaDto } from './articulos.service';

@Component({
  selector: 'ngx-editar-articulo',
  templateUrl: './editar-articulo.component.html',
  styleUrls: ['./editar-articulo.component.scss'],
})
export class EditarArticuloComponent implements OnInit, OnDestroy {
  @Input() codigo = '';
  @Input() usuario = 0;
  @Input() activo = true;

  private readonly destroy$ = new Subject<void>();
  private familiasSub?: Subscription;
  private detalle?: ArticuloDetalle;

  departamentos: DepartamentoDto[] = [];
  familias: FamiliaDto[] = [];
  cargando = false;
  cargandoFamilias = false;
  guardando = false;
  errorCarga = '';
  errorFamilias = '';
  errorGuardado = '';

  readonly camposNumericos = [
    { campo: 'PrecioFinalImpuestos', titulo: 'Precio público', paso: '0.01' },
    { campo: 'Costo', titulo: 'Costo', paso: '0.01' },
    { campo: 'PrecioMayoreo', titulo: 'Precio mayoreo', paso: '0.01' },
    { campo: 'PrecioMayoreoCred', titulo: 'Precio mayoreo crédito', paso: '0.01' },
    { campo: 'ImpuestoUno', titulo: 'Impuesto uno', paso: '0.01' },
    { campo: 'ImpuestoDos', titulo: 'Impuesto dos', paso: '0.01' },
    { campo: 'ImpuestoTres', titulo: 'Impuesto tres', paso: '1' },
  ] as const;

  readonly form = this.fb.nonNullable.group({
    Descripcion: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)]],
    Departamento: ['', Validators.required],
    Familia: ['', Validators.required],
    UMedida: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(25)]],
    ClaveSat: ['', Validators.maxLength(100)],
    PrecioFinalImpuestos: [null as number | null, [Validators.required, Validators.min(0)]],
    Costo: [null as number | null, [Validators.required, Validators.min(0)]],
    PrecioMayoreo: [null as number | null, [Validators.required, Validators.min(0)]],
    PrecioMayoreoCred: [null as number | null, [Validators.required, Validators.min(0)]],
    ImpuestoUno: [null as number | null, [Validators.required, Validators.min(0)]],
    ImpuestoDos: [null as number | null, [Validators.required, Validators.min(0)]],
    ImpuestoTres: [null as number | null, [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)]],
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly articulos: ArticulosService,
    private readonly dialogRef: NbDialogRef<EditarArticuloComponent>,
  ) {}

  ngOnInit(): void {
    if (this.activo) {
      this.cargarArticulo();
    }
    this.form.controls.Departamento.valueChanges.pipe(takeUntil(this.destroy$)).subscribe((departamento) => {
      this.form.controls.Familia.reset('');
      this.cargarFamilias(departamento);
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  cargarArticulo(): void {
    this.cargando = true;
    this.errorCarga = '';
    forkJoin({
      detalle: this.articulos.getArticuloParaEditar(this.codigo),
      departamentos: this.articulos.getDepartamentos(),
    }).pipe(takeUntil(this.destroy$)).subscribe({
      next: ({ detalle, departamentos }) => {
        this.detalle = detalle;
        this.departamentos = departamentos;
        const departamento = String(detalle.Departamento ?? '').trim();
        this.form.reset({
          Descripcion: detalle.Descripcion.trim(),
          Departamento: departamento,
          Familia: String(detalle.Familia ?? '').trim(),
          UMedida: detalle.UMedida?.trim() ?? '',
          ClaveSat: detalle.ClaveSat?.trim() ?? '',
          PrecioFinalImpuestos: detalle.PrecioOriginal,
          Costo: detalle.Costo,
          PrecioMayoreo: detalle.PrecioMayoreo,
          PrecioMayoreoCred: detalle.PrecioMayoreoCred,
          ImpuestoUno: this.valorImpuesto(detalle.ImpuestoUno),
          ImpuestoDos: this.valorImpuesto(detalle.ImpuestoDos),
          ImpuestoTres: this.valorImpuesto(detalle.ImpuestoTres),
        }, { emitEvent: false });
        this.cargando = false;
        this.cargarFamilias(departamento);
      },
      error: (error) => {
        this.errorCarga = error?.error?.message || error?.message || 'No se pudo cargar el artículo.';
        this.cargando = false;
      },
    });
  }

  cargarFamilias(departamento = this.form.controls.Departamento.value): void {
    this.familiasSub?.unsubscribe();
    this.familias = [];
    this.errorFamilias = '';
    this.cargandoFamilias = !!departamento;
    if (!departamento) {
      return;
    }

    this.familiasSub = this.articulos.getFamilias(Number(departamento))
      .pipe(takeUntil(this.destroy$)).subscribe({
        next: (familias) => {
          this.familias = familias;
          const familia = this.form.controls.Familia;
          if (!familias.some((item) => String(item.Id) === familia.value)) {
            familia.reset('');
          }
          this.cargandoFamilias = false;
        },
        error: (error) => {
          this.errorFamilias = error?.error?.message || error?.message || 'No se pudieron cargar las familias.';
          this.cargandoFamilias = false;
        },
      });
  }

  guardar(): void {
    if (!this.activo || !this.detalle || this.cargandoFamilias || this.errorFamilias || this.guardando) {
      return;
    }

    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }

    const valores = this.form.getRawValue();
    this.errorGuardado = '';
    this.guardando = true;
    this.form.disable({ emitEvent: false });
    this.articulos.updateArticulo({
      Codigo: this.codigo,
      IdUsuario: this.usuario,
      Descripcion: valores.Descripcion.trim(),
      Familia: valores.Familia,
      UMedida: valores.UMedida.trim(),
      ClaveSat: valores.ClaveSat.trim(),
      PrecioFinalImpuestos: valores.PrecioFinalImpuestos!,
      Costo: valores.Costo!,
      PrecioMayoreo: valores.PrecioMayoreo!,
      PrecioMayoreoCred: valores.PrecioMayoreoCred!,
      ImpuestoUno: String(valores.ImpuestoUno),
      ImpuestoDos: String(valores.ImpuestoDos),
      ImpuestoTres: String(valores.ImpuestoTres),
      Inventariable: this.detalle.Inventariable,
      MermaAutorizada: this.detalle.MermaAutorizada,
    }).pipe(takeUntil(this.destroy$)).subscribe({
      next: () => this.dialogRef.close(true),
      error: (error) => {
        this.errorGuardado = error?.error?.message || error?.message || 'No se pudo guardar el artículo.';
        this.form.enable({ emitEvent: false });
        this.guardando = false;
      },
    });
  }

  cerrar(): void {
    this.dialogRef.close();
  }

  private valorImpuesto(valor: string | number | null): number | null {
    return String(valor ?? '').trim() ? Number(valor) : null;
  }
}
