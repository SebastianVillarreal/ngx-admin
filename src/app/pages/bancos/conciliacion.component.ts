import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { finalize } from 'rxjs/operators';
import * as XLSX from 'xlsx';

import { ConciliacionService, FichaBanco } from './conciliacion.service';

@Component({
  selector: 'ngx-conciliacion',
  templateUrl: './conciliacion.component.html',
  styleUrls: ['./conciliacion.component.scss'],
})
export class ConciliacionComponent implements OnInit, OnDestroy {
  readonly columns: { key: keyof FichaBanco; label: string; numeric?: boolean }[] = [
    { key: 'Concepto', label: 'Concepto' },
    { key: 'IdFicha', label: 'Id ficha' },
    { key: 'TipoFicha', label: 'Tipo ficha' },
    { key: 'Importe', label: 'Importe', numeric: true },
    { key: 'FechaVenta', label: 'Fecha venta' },
    { key: 'FechaActualizacion', label: 'Fecha actualización' },
    { key: 'IdMovimientoBanco', label: 'Id movimiento banco' },
    { key: 'FechaMovimiento', label: 'Fecha movimiento' },
    { key: 'Descripcion', label: 'Descripción' },
    { key: 'EstatusConciliacion', label: 'Estatus' },
    { key: 'DiasDiferencia', label: 'Días diferencia', numeric: true },
  ];

  readonly moneda = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
  readonly entero = new Intl.NumberFormat('es-MX');
  readonly promedio = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  private readonly comparador = new Intl.Collator('es-MX', { numeric: true, sensitivity: 'base' });
  private consulta?: Subscription;

  fechaInicial = '';
  fechaFinal = '';
  loading = false;
  error = '';
  errorFechas = '';
  searchTerm = '';
  sortKey: keyof FichaBanco = 'IdFicha';
  sortDirection: 'ascending' | 'descending' = 'descending';
  pageSize = 10;
  page = 1;
  items: FichaBanco[] = [];
  displayItems: FichaBanco[] = [];
  resumen = this.calcularResumen();

  constructor(private readonly servicio: ConciliacionService) {}

  ngOnInit(): void {
    const hoy = new Date();
    const mes = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`;
    this.fechaInicial = `${mes}-01`;
    this.fechaFinal = `${mes}-${String(hoy.getDate()).padStart(2, '0')}`;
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
    this.searchTerm = '';
    this.recibirResultados([]);
    this.consulta = this.servicio.consultar(this.fechaInicial, this.fechaFinal).pipe(
      finalize(() => { this.loading = false; }),
    ).subscribe({
      next: items => this.recibirResultados(items),
      error: error => {
        this.error = error instanceof Error ? error.message : 'Error al consultar la conciliación.';
      },
    });
  }

  onSearch(term: string): void {
    this.searchTerm = term;
    this.aplicarFiltroYOrden();
  }

  ordenar(key: keyof FichaBanco): void {
    this.sortDirection = this.sortKey === key && this.sortDirection === 'ascending' ? 'descending' : 'ascending';
    this.sortKey = key;
    this.aplicarFiltroYOrden();
  }

  cambiarTamano(size: number): void {
    this.pageSize = size;
    this.page = 1;
  }

  get totalPages(): number {
    return Math.ceil(this.displayItems.length / this.pageSize);
  }

  get pageStart(): number {
    return this.displayItems.length ? (this.page - 1) * this.pageSize + 1 : 0;
  }

  get pageEnd(): number {
    return Math.min(this.page * this.pageSize, this.displayItems.length);
  }

  get paginatedItems(): FichaBanco[] {
    return this.displayItems.slice((this.page - 1) * this.pageSize, this.pageEnd);
  }

  trackByItem(_: number, item: FichaBanco): FichaBanco {
    return item;
  }

  esConciliado(item: FichaBanco): boolean {
    return item.EstatusConciliacion?.toUpperCase() === 'CONCILIADO';
  }

  exportar(): void {
    if (this.loading || !this.displayItems.length) {
      return;
    }

    const rows = [
      this.columns.map(column => column.label),
      ...this.displayItems.map(item => this.columns.map(column => item[column.key] ?? '')),
    ];
    const sheet = XLSX.utils.aoa_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, 'Conciliación');
    XLSX.writeFile(workbook, 'conciliacion-fichas-bancos.xlsx');
  }

  private recibirResultados(items: FichaBanco[]): void {
    this.items = items;
    this.resumen = this.calcularResumen();
    this.aplicarFiltroYOrden();
  }

  private aplicarFiltroYOrden(): void {
    const term = this.searchTerm.trim().toLocaleLowerCase('es-MX');
    this.displayItems = this.items.filter(item => !term || this.columns.some(({ key }) => {
      const value = key === 'Importe' ? this.moneda.format(Number(item.Importe || 0)) : item[key];
      return String(value ?? '').toLocaleLowerCase('es-MX').includes(term);
    }));
    const direction = this.sortDirection === 'ascending' ? 1 : -1;
    this.displayItems.sort((a, b) => {
      const left = a[this.sortKey];
      const right = b[this.sortKey];
      const order = typeof left === 'number' && typeof right === 'number'
        ? left - right
        : this.comparador.compare(String(left ?? ''), String(right ?? ''));
      return direction * order;
    });
    this.page = 1;
  }

  private calcularResumen() {
    let conciliados = 0;
    let importeConciliado = 0;
    let importe = 0;
    let dias = 0;

    for (const item of this.items) {
      const importeFicha = Number(item.Importe || 0);
      importe += importeFicha;
      dias += Number(item.DiasDiferencia || 0);
      if (this.esConciliado(item)) {
        conciliados++;
        importeConciliado += importeFicha;
      }
    }

    return {
      conciliados,
      pendientes: this.items.length - conciliados,
      importeConciliado,
      importePendiente: importe - importeConciliado,
      importe,
      diasPromedio: this.items.length ? dias / this.items.length : 0,
    };
  }
}
