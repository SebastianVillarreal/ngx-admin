import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';

import { ColumnaTabla } from '../../../@theme/components/tabla-datos/tabla-datos.component';
import { AuthService } from '../../../auth/auth.service';
import { ProveedorItem, ProveedoresService } from '../proveedores/proveedores.service';
import { DetalleSellOut, FolioFondo, FondosService, ResultadoImportacionCargo, VistaFoliosFondo } from './fondos.service';

const TITULOS: Record<VistaFoliosFondo, string> = {
  cargo: 'Cargo a fondos',
  'bitacora-cargos': 'Bitácora de cargos a fondos',
  'bitacora-sell-out': 'Bitácora Sell Out',
};

@Component({
  selector: 'ngx-folios-fondo',
  templateUrl: './folios-fondo.component.html',
  styleUrls: ['./fondos.component.scss'],
})
export class FoliosFondoComponent implements OnInit {
  readonly vista: VistaFoliosFondo;
  readonly titulo: string;
  readonly columnas: ColumnaTabla<FolioFondo>[];
  readonly columnasDetalle: ColumnaTabla<DetalleSellOut>[];
  readonly periodo = new FormGroup({
    inicio: new FormControl('', { nonNullable: true, validators: Validators.required }),
    fin: new FormControl('', { nonNullable: true, validators: Validators.required }),
  });
  readonly registro = new FormGroup({
    archivo: new FormControl<File | null>(null, Validators.required),
    fechaInicial: new FormControl('', { nonNullable: true, validators: Validators.required }),
    fechaFinal: new FormControl('', { nonNullable: true, validators: Validators.required }),
    proveedor: new FormControl<number | null>(null, Validators.required),
    descripcion: new FormControl('', {
      nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(300)],
    }),
    matriz: new FormControl(true, { nonNullable: true }),
    mina: new FormControl(true, { nonNullable: true }),
  });
  readonly moneda = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
  readonly aplicados = new Set<number>();
  folios: FolioFondo[] = [];
  detalle: DetalleSellOut[] = [];
  totalesDetalle: Partial<Record<keyof DetalleSellOut, number>> = {};
  seleccionado?: FolioFondo;
  porAplicar?: FolioFondo;
  proveedores: ProveedorItem[] = [];
  filtroProveedor = '';
  consultado = false;
  cargando = false;
  cargandoDetalle = false;
  cargandoProveedores = false;
  importando = false;
  aplicando = false;
  errorPeriodo = '';
  errorFolios = '';
  errorDetalle = '';
  errorProveedores = '';
  errorImportacion = '';
  errorAplicacion = '';
  mensajeAplicacion = '';
  importacion?: ResultadoImportacionCargo;

  constructor(
    route: ActivatedRoute,
    private readonly fondos: FondosService,
    private readonly proveedoresApi: ProveedoresService,
    private readonly auth: AuthService,
  ) {
    this.vista = route.snapshot.data.vista as VistaFoliosFondo;
    this.titulo = TITULOS[this.vista];
    this.columnas = [
      { key: 'Folio', label: 'Folio' },
      { key: 'Descripcion', label: 'Descripción' },
      { key: 'Cantidad', label: 'Cantidad' },
      { key: 'Monto', label: 'Monto', format: 'moneda' },
    ];
    if (this.vista === 'cargo') {
      this.columnas.push({ key: 'Fecha', label: 'Fecha de registro', format: 'fecha' });
    }
    this.columnas.push(
      { key: 'FechaInicial', label: 'Inicio', format: 'fecha' },
      { key: 'FechaFinal', label: 'Fin', format: 'fecha' },
      { key: 'Proveedor', label: this.vista === 'bitacora-cargos' ? 'Cve. proveedor' : 'Proveedor' },
    );
    if (this.vista === 'bitacora-sell-out') {
      this.columnas.push({ key: 'IdNotaCargo', label: 'Nota de cargo' });
    }
    this.columnas.push({ key: 'Usuario', label: 'Usuario' });
    this.columnasDetalle = [
      { key: 'Articulo', label: 'Código' },
      { key: 'DescripcionArticulo', label: 'Descripción' },
      { key: 'Departamento', label: 'Departamento' },
      { key: 'Familia', label: 'Familia' },
      { key: 'VentasMatriz', label: 'Ventas matriz' },
      { key: 'VentasSucursal', label: 'Ventas sucursal' },
      { key: 'VentasTotales', label: 'Ventas totales' },
    ];
    if (this.vista !== 'bitacora-sell-out') {
      this.columnasDetalle.push({ key: 'Descuento', label: 'Descuento', format: 'moneda' });
    }
    this.columnasDetalle.push({ key: 'TotalDescuento', label: 'Total descuento', format: 'moneda' });
  }

  ngOnInit(): void {
    if (this.vista === 'cargo') {
      void this.cargarProveedores();
      void this.cargarFolios();
    }
  }

  get proveedoresFiltrados(): ProveedorItem[] {
    const filtro = this.filtroProveedor.trim().toLocaleLowerCase('es-MX');
    const seleccionado = this.registro.controls.proveedor.value;
    return this.proveedores.filter(item => item.Id === seleccionado ||
      [item.nombre, item.clave, String(item.Id)].some(valor => valor?.toLocaleLowerCase('es-MX').includes(filtro)));
  }

  async cargarProveedores(): Promise<void> {
    this.cargandoProveedores = true;
    this.errorProveedores = '';
    try {
      this.proveedores = await this.proveedoresApi.obtenerProveedores().toPromise();
    } catch (error) {
      this.errorProveedores = this.mensaje(error, 'No se pudieron cargar los proveedores.');
    } finally {
      this.cargandoProveedores = false;
    }
  }

  async cargarFolios(): Promise<void> {
    if (this.cargando) {
      return;
    }
    this.errorPeriodo = '';
    const { inicio, fin } = this.periodo.getRawValue();
    if (this.vista !== 'cargo' && (!inicio || !fin || inicio > fin)) {
      this.errorPeriodo = 'Captura un rango de fechas válido.';
      return;
    }
    this.seleccionado = undefined;
    this.cargando = true;
    this.consultado = true;
    this.errorFolios = '';
    try {
      this.folios = await this.fondos.foliosFondo(this.vista, inicio, fin).toPromise();
    } catch (error) {
      this.folios = [];
      this.errorFolios = this.mensaje(error, 'No se pudieron cargar los folios.');
    } finally {
      this.cargando = false;
    }
  }

  async verDetalle(folio: FolioFondo): Promise<void> {
    this.seleccionado = folio;
    this.cargandoDetalle = true;
    this.detalle = [];
    this.totalesDetalle = {};
    this.errorDetalle = '';
    const consulta = this.vista === 'bitacora-sell-out'
      ? this.fondos.detalle(folio.Folio)
      : this.fondos.detalleCargo(folio.Folio);
    try {
      this.detalle = await consulta.toPromise();
      this.totalesDetalle = {
        TotalDescuento: this.detalle.reduce((total, item) => total + Number(item.TotalDescuento ?? 0), 0),
      };
    } catch (error) {
      this.errorDetalle = this.mensaje(error, 'No se pudo cargar el detalle del folio.');
    } finally {
      this.cargandoDetalle = false;
    }
  }

  elegirArchivo(input: HTMLInputElement): void {
    this.registro.controls.archivo.setValue(input.files?.[0] ?? null);
    this.registro.controls.archivo.markAsTouched();
  }

  async importar(input: HTMLInputElement): Promise<void> {
    if (this.importando || this.aplicando || this.cargando || this.cargandoProveedores) {
      return;
    }
    this.registro.markAllAsTouched();
    this.errorImportacion = '';
    this.importacion = undefined;
    const { archivo, descripcion, fechaInicial, fechaFinal, proveedor, matriz, mina } = this.registro.getRawValue();
    const usuario = this.auth.getUser()?.Id;
    const sucursales = [...(matriz ? ['1'] : []), ...(mina ? ['2'] : [])];
    if (this.registro.invalid || !archivo || !proveedor || fechaInicial > fechaFinal || !sucursales.length ||
        !archivo.size || !/\.xlsx$/i.test(archivo.name) || !usuario) {
      this.errorImportacion = !usuario ? 'Vuelve a iniciar sesión para importar.'
        : 'Completa los campos, selecciona un archivo .xlsx y valida las fechas y sucursales.';
      return;
    }
    this.importando = true;
    this.registro.disable();
    try {
      this.importacion = await this.fondos.importarCargo({
        archivo, descripcion: descripcion.trim(), fechaInicial, fechaFinal, proveedor, sucursales,
      }, usuario).toPromise();
      this.registro.reset({ matriz: true, mina: true });
      this.filtroProveedor = '';
      input.value = '';
      await this.cargarFolios();
    } catch (error) {
      this.errorImportacion = this.mensaje(error, 'No se pudo importar el archivo.');
    } finally {
      this.registro.enable();
      this.importando = false;
    }
  }

  async aplicar(folio: FolioFondo): Promise<void> {
    if (this.aplicando || this.importando || this.aplicados.has(folio.Folio)) {
      return;
    }
    this.errorAplicacion = '';
    this.mensajeAplicacion = '';
    const usuario = this.auth.getUser()?.Id;
    if (!usuario) {
      this.errorAplicacion = 'Vuelve a iniciar sesión para aplicar el descuento.';
      return;
    }
    this.aplicando = true;
    try {
      const resultado = await this.fondos.aplicarCargo(folio.Folio, usuario).toPromise();
      this.aplicados.add(folio.Folio);
      this.porAplicar = undefined;
      this.mensajeAplicacion = `Descuento aplicado al folio ${folio.Folio}. Monto: ${this.moneda.format(resultado.Monto)}.`;
      await this.cargarFolios();
    } catch (error) {
      this.errorAplicacion = this.mensaje(error, 'No se pudo aplicar el descuento.');
    } finally {
      this.aplicando = false;
    }
  }

  private mensaje(error: unknown, respaldo: string): string {
    return error instanceof Error ? error.message : respaldo;
  }
}
