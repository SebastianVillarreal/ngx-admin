import { Component, OnDestroy, OnInit } from '@angular/core';
import { NbDialogService } from '@nebular/theme';
import { Subject, Subscription, of } from 'rxjs';
import { debounceTime, finalize, takeUntil } from 'rxjs/operators';
import * as XLSX from 'xlsx';

import { AuthService } from '../../../auth/auth.service';
import { ArticuloDto, ArticulosService } from './articulos.service';
import { EditarArticuloComponent } from './editar-articulo.component';

const COLUMNAS = [
  { campo: 'Codigo', titulo: 'Código', moneda: false },
  { campo: 'Descripcion', titulo: 'Descripción', moneda: false },
  { campo: 'NombreDepartamento', titulo: 'Departamento', moneda: false },
  { campo: 'NombreFamilia', titulo: 'Familia', moneda: false },
  { campo: 'CostoEstandar', titulo: 'Último costo', moneda: true },
  { campo: 'PrecioPv', titulo: 'Precio público', moneda: true },
  { campo: 'PrecioOferta', titulo: 'Precio oferta', moneda: true },
  { campo: 'Iva', titulo: 'IVA', moneda: false },
  { campo: 'Ieps', titulo: 'IEPS', moneda: false },
  { campo: 'ClaveSat', titulo: 'Clave SAT', moneda: false },
] as const;

type CampoOrden = typeof COLUMNAS[number]['campo'];
type DireccionOrden = 'ascending' | 'descending';
type CampoCheck = 'Inventariable' | 'Estatus';

@Component({
  selector: 'ngx-articulos',
  styleUrls: ['./articulos.component.scss'],
  templateUrl: './articulos.component.html',
})
export class ArticulosComponent implements OnInit, OnDestroy {
  readonly columnas = COLUMNAS;
  readonly pageSizeOptions = [10, 25, 50, 100];
  private readonly destroy$ = new Subject<void>();
  private readonly buscar$ = new Subject<void>();
  private readonly collator = new Intl.Collator('es', { sensitivity: 'base', numeric: true });
  private listaSub?: Subscription;
  private exportSub?: Subscription;
  private articulosCompletos: ArticuloDto[] | null = null;

  articulos: ArticuloDto[] = [];
  pageSize = 10;
  page = 1;
  quickSearch = '';
  totalCount = 0;
  campoOrden: CampoOrden | null = null;
  direccionOrden: DireccionOrden = 'ascending';
  loading = false;
  exporting = false;
  togglePending = false;
  error = '';
  accionError = '';

  constructor(
    private readonly articulosSvc: ArticulosService,
    private readonly auth: AuthService,
    private readonly dialog: NbDialogService,
  ) {}

  ngOnInit(): void {
    this.buscar$.pipe(debounceTime(300), takeUntil(this.destroy$))
      .subscribe(() => this.cargarArticulos());
    this.cargarArticulos();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get totalPages(): number {
    return Math.ceil(this.totalCount / this.pageSize);
  }

  get rangeStart(): number {
    return this.articulos.length ? (this.page - 1) * this.pageSize + 1 : 0;
  }

  get rangeEnd(): number {
    return this.rangeStart ? this.rangeStart + this.articulos.length - 1 : 0;
  }

  onQuickSearch(text: string): void {
    this.quickSearch = text;
    this.page = 1;
    this.articulosCompletos = null;
    this.listaSub?.unsubscribe();
    this.exportSub?.unsubscribe();
    this.error = '';
    this.accionError = '';
    this.loading = true;
    this.buscar$.next();
  }

  onPageSizeChange(size: number): void {
    this.pageSize = size;
    this.page = 1;
    this.cargarArticulos();
  }

  cambiarPagina(page: number): void {
    this.page = page;
    this.cargarArticulos();
  }

  ordenar(campo: CampoOrden): void {
    this.direccionOrden = this.campoOrden === campo && this.direccionOrden === 'ascending'
      ? 'descending'
      : 'ascending';
    this.campoOrden = campo;
    this.page = 1;
    this.cargarArticulos();
  }

  actualizar(): void {
    this.articulosCompletos = null;
    this.cargarArticulos();
  }

  trackByCodigo(_index: number, articulo: ArticuloDto): string {
    return articulo.Codigo;
  }

  editar(articulo: ArticuloDto): void {
    const usuario = this.auth.getUser()?.Id;
    if (!usuario) {
      this.accionError = 'Vuelve a iniciar sesión para editar artículos.';
      return;
    }

    this.accionError = '';
    this.dialog.open(EditarArticuloComponent, {
      context: { codigo: articulo.Codigo.trim(), usuario, activo: articulo.Estatus === 1 },
      closeOnBackdropClick: false,
      closeOnEsc: false,
    }).onClose.pipe(takeUntil(this.destroy$)).subscribe((guardado) => {
      if (guardado) {
        this.actualizar();
      }
    });
  }

  cambiarCheck(articulo: ArticuloDto, campo: CampoCheck, event: Event): void {
    const input = event.target as HTMLInputElement;
    const marcado = input.checked;
    input.checked = articulo[campo] === 1;
    const usuario = this.auth.getUser()?.Id;
    if (!usuario) {
      this.accionError = 'Vuelve a iniciar sesión para actualizar el artículo.';
      return;
    }

    this.accionError = '';
    this.togglePending = true;
    this.articulosSvc.activarArticulo({
      Codigo: articulo.Codigo.trim(),
      Estatus: String(campo === 'Estatus' ? Number(marcado) : articulo.Estatus),
      Inventariable: String(campo === 'Inventariable' ? Number(marcado) : articulo.Inventariable),
      Usuario: String(usuario),
    }).pipe(
      takeUntil(this.destroy$),
      finalize(() => { this.togglePending = false; }),
    ).subscribe((ok) => {
      if (!ok) {
        this.accionError = `No se pudo actualizar el artículo ${articulo.Codigo.trim()}.`;
        return;
      }
      articulo[campo] = Number(marcado);
      this.actualizar();
    });
  }

  exportToExcel(): void {
    this.accionError = '';
    this.exporting = true;
    const resultado$ = this.articulosCompletos
      ? of(this.articulosCompletos)
      : this.articulosSvc.getTodosArticulos(this.quickSearch.trim());

    this.exportSub = resultado$.pipe(
      takeUntil(this.destroy$),
      finalize(() => { this.exporting = false; }),
    ).subscribe({
      next: (items) => {
        if (!items.length) {
          this.accionError = 'No hay artículos para exportar.';
          return;
        }
        const filas = this.campoOrden ? this.aplicarOrden(items, this.campoOrden) : items;
        const hoja = XLSX.utils.aoa_to_sheet([
          [...this.columnas.map(({ titulo }) => titulo), 'Inventariable', 'Estatus', 'Piso'],
          ...filas.map((item) => [
            ...this.columnas.map(({ campo }) => item[campo]),
            item.Inventariable === 1 ? 'Sí' : 'No',
            item.Estatus === 1 ? 'Activo' : 'Inactivo',
            item.SoloPiso === 1 ? 'Sí' : 'No',
          ]),
        ]);
        const libro = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(libro, hoja, 'Artículos');
        XLSX.writeFile(libro, 'articulos.xlsx');
      },
      error: () => { this.accionError = 'No se pudo cargar el resultado completo para exportar.'; },
    });
  }

  private cargarArticulos(): void {
    this.listaSub?.unsubscribe();
    this.loading = true;
    this.error = '';
    const search = this.quickSearch.trim();
    const campo = this.campoOrden;

    if (campo) {
      const resultado$ = this.articulosCompletos
        ? of(this.articulosCompletos)
        : this.articulosSvc.getTodosArticulos(search);

      this.listaSub = resultado$.pipe(takeUntil(this.destroy$)).subscribe({
        next: (items) => {
          this.articulosCompletos = items;
          this.totalCount = items.length;
          this.page = Math.min(this.page, Math.max(1, this.totalPages));
          const skip = (this.page - 1) * this.pageSize;
          this.articulos = this.aplicarOrden(items, campo).slice(skip, skip + this.pageSize);
          this.loading = false;
        },
        error: (error) => this.mostrarErrorLista(error),
      });
      return;
    }

    const skip = (this.page - 1) * this.pageSize;
    this.listaSub = this.articulosSvc.getPaginaArticulos({ skip, pageSize: this.pageSize, search })
      .pipe(takeUntil(this.destroy$)).subscribe({
        next: ({ rows, total }) => {
          if (!rows.length && this.page > 1) {
            this.page = 1;
            this.cargarArticulos();
            return;
          }
          this.articulos = rows;
          this.totalCount = total;
          this.loading = false;
        },
        error: (error) => this.mostrarErrorLista(error),
      });
  }

  private mostrarErrorLista(error: Error): void {
    this.error = error.message || 'No se pudieron cargar los artículos.';
    this.articulos = [];
    this.totalCount = 0;
    this.loading = false;
  }

  private aplicarOrden(items: ArticuloDto[], campo: CampoOrden): ArticuloDto[] {
    const direccion = this.direccionOrden === 'ascending' ? 1 : -1;
    return [...items].sort((a, b) => {
      const primero = a[campo];
      const segundo = b[campo];
      const comparacion = typeof primero === 'number' && typeof segundo === 'number'
        ? primero - segundo
        : this.collator.compare(String(primero ?? ''), String(segundo ?? ''));
      return direccion * comparacion || this.collator.compare(a.Codigo, b.Codigo);
    });
  }
}
