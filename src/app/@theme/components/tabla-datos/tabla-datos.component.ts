import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, TemplateRef } from '@angular/core';
import { NbButtonModule } from '@nebular/theme';
import * as XLSX from 'xlsx';

import { ThemeModule } from '../../theme.module';

export interface ColumnaTabla<T> {
  key: keyof T;
  label: string;
  format?: 'moneda' | 'coincide' | 'estatus' | 'fecha';
}

@Component({
  selector: 'ngx-tabla-datos',
  standalone: true,
  imports: [CommonModule, ThemeModule, NbButtonModule],
  templateUrl: './tabla-datos.component.html',
  styleUrls: ['./tabla-datos.component.scss'],
})
export class TablaDatosComponent<T extends object> implements OnChanges {
  @Input() items: T[] = [];
  @Input() columns: ColumnaTabla<T>[] = [];
  @Input() actions?: TemplateRef<{ $implicit: T }>;
  @Input() cellTemplates: Partial<Record<keyof T, TemplateRef<{ $implicit: T }>>> = {};
  @Input() label = '';
  @Input() filename = '';
  @Input() defaultSort: keyof T;
  @Input() totals: Partial<Record<keyof T, number>> = {};
  @Input() loading = false;
  @Input() error = '';
  @Input() sortInicial: 'ascending' | 'descending' = 'descending';
  @Output() refresh = new EventEmitter<void>();

  readonly moneda = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
  private readonly comparador = new Intl.Collator('es-MX', { numeric: true, sensitivity: 'base' });
  displayItems: T[] = [];
  searchTerm = '';
  page = 1;
  pageSize = 10;
  sortKey: keyof T;
  sortDirection: 'ascending' | 'descending' = 'descending';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes.defaultSort || !this.sortKey) {
      this.sortKey = this.defaultSort;
      this.sortDirection = this.sortInicial;
    }
    if (changes.items || changes.columns || changes.defaultSort) {
      this.aplicar();
    }
  }

  filtrar(term: string): void {
    this.searchTerm = term;
    this.aplicar();
  }

  ordenar(key: keyof T): void {
    this.sortDirection = this.sortKey === key && this.sortDirection === 'ascending' ? 'descending' : 'ascending';
    this.sortKey = key;
    this.aplicar();
  }

  cambiarTamano(size: number): void {
    this.pageSize = size;
    this.page = 1;
  }

  get totalPages(): number {
    return Math.ceil(this.displayItems.length / this.pageSize);
  }

  get tieneTotales(): boolean {
    return Object.keys(this.totals).length > 0;
  }

  get pageStart(): number {
    return this.displayItems.length ? (this.page - 1) * this.pageSize + 1 : 0;
  }

  get pageEnd(): number {
    return Math.min(this.page * this.pageSize, this.displayItems.length);
  }

  get paginatedItems(): T[] {
    return this.displayItems.slice((this.page - 1) * this.pageSize, this.pageEnd);
  }

  trackByItem(_: number, item: T): T {
    return item;
  }

  texto(item: T, column: ColumnaTabla<T>): string {
    const value = item[column.key];
    switch (column.format) {
      case 'moneda': return value == null ? '' : this.moneda.format(Number(value));
      case 'coincide': return Number(value) === 1 ? 'Sí' : 'No';
      default: return String(value ?? '');
    }
  }

  exportar(): void {
    if (this.loading || this.error || !this.displayItems.length) {
      return;
    }
    const rows = this.displayItems.map(item => this.columns.map(column => {
      const value = item[column.key];
      if (column.format === 'coincide') {
        return this.texto(item, column);
      }
      return typeof value === 'number' ? value : String(value ?? '');
    }));
    const sheet = XLSX.utils.aoa_to_sheet([this.columns.map(column => column.label), ...rows]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, 'Resultados');
    XLSX.writeFile(workbook, this.filename);
  }

  private aplicar(): void {
    const term = this.searchTerm.trim().toLocaleLowerCase('es-MX');
    this.displayItems = this.items.filter(item => !term || this.columns.some(column =>
      this.texto(item, column).toLocaleLowerCase('es-MX').includes(term),
    ));
    const direction = this.sortDirection === 'ascending' ? 1 : -1;
    const ordenarFechas = this.columns.find(column => column.key === this.sortKey)?.format === 'fecha';
    const fechaOrdenable = (value: unknown) => String(value ?? '')
      .replace(/^(\d{2})\/(\d{2})\/(\d{4})/, '$3-$2-$1');
    this.displayItems.sort((a, b) => {
      const left = a[this.sortKey];
      const right = b[this.sortKey];
      const order = ordenarFechas
        ? this.comparador.compare(fechaOrdenable(left), fechaOrdenable(right))
        : typeof left === 'number' && typeof right === 'number'
        ? left - right
        : this.comparador.compare(String(left ?? ''), String(right ?? ''));
      return direction * order;
    });
    this.page = 1;
  }
}
