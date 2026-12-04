import { Component, OnInit } from '@angular/core';
import { ColumnaTabla } from '../../../@theme/components/tabla-datos/tabla-datos.component';

import { BalanceFondo, CompradorFondo, FondoProveedor, FondosService, ResumenFondo } from './fondos.service';

@Component({
  selector: 'ngx-fondos-compras',
  templateUrl: './fondos.component.html',
  styleUrls: ['./fondos.component.scss'],
})
export class FondosComponent implements OnInit {
  readonly columnas: ColumnaTabla<FondoProveedor>[] = [
    { key: 'IdProveedor', label: 'Cve. proveedor' },
    { key: 'NombreProveedor', label: 'Proveedor' },
    { key: 'Abonos', label: 'Abonos', format: 'moneda' },
    { key: 'Cargos', label: 'Cargos', format: 'moneda' },
    { key: 'Total', label: 'Fondo', format: 'moneda' },
  ];
  readonly columnasBalance: ColumnaTabla<BalanceFondo>[] = [
    { key: 'Concepto', label: 'Concepto' },
    { key: 'MontoCargo', label: 'Cargo', format: 'moneda' },
    { key: 'MontoAbono', label: 'Abono', format: 'moneda' },
    { key: 'Fecha', label: 'Fecha', format: 'fecha' },
  ];
  readonly moneda = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
  readonly porcentaje = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  compradores: CompradorFondo[] = [];
  idComprador = 0;
  idConsultado = 0;
  resumen: ResumenFondo[] = [];
  proveedores: FondoProveedor[] = [];
  balance: BalanceFondo[] = [];
  proveedor?: FondoProveedor;
  cargandoCompradores = false;
  cargandoResumen = false;
  cargandoProveedores = false;
  cargandoBalance = false;
  errorCompradores = '';
  errorResumen = '';
  errorProveedores = '';
  errorBalance = '';

  constructor(private readonly fondos: FondosService) {}

  ngOnInit(): void {
    void this.cargarCompradores();
    void this.calcular();
  }

  async cargarCompradores(): Promise<void> {
    this.cargandoCompradores = true;
    this.errorCompradores = '';
    try {
      this.compradores = await this.fondos.compradores().toPromise();
    } catch {
      this.errorCompradores = 'No se pudieron cargar los compradores.';
    } finally {
      this.cargandoCompradores = false;
    }
  }

  async calcular(): Promise<void> {
    this.cargandoResumen = true;
    this.errorResumen = '';
    try {
      this.resumen = await this.fondos.resumen().toPromise();
    } catch {
      this.errorResumen = 'No se pudo calcular el resumen de fondos.';
    } finally {
      this.cargandoResumen = false;
    }
  }

  async mostrar(idComprador: number): Promise<void> {
    if (!idComprador || this.cargandoProveedores || this.cargandoBalance) {
      return;
    }
    this.idConsultado = idComprador;
    this.proveedor = undefined;
    this.proveedores = [];
    this.errorProveedores = '';
    this.cargandoProveedores = true;
    try {
      this.proveedores = await this.fondos.proveedores(idComprador).toPromise();
    } catch {
      this.errorProveedores = 'No se pudo consultar el detalle de fondos.';
    } finally {
      this.cargandoProveedores = false;
    }
  }

  async verBalance(proveedor: FondoProveedor): Promise<void> {
    if (this.cargandoBalance) {
      return;
    }
    this.proveedor = proveedor;
    this.balance = [];
    this.errorBalance = '';
    this.cargandoBalance = true;
    try {
      this.balance = await this.fondos.balance(proveedor.IdProveedor, this.idConsultado).toPromise();
    } catch {
      this.errorBalance = 'No se pudo consultar el balance del proveedor.';
    } finally {
      this.cargandoBalance = false;
    }
  }
}
