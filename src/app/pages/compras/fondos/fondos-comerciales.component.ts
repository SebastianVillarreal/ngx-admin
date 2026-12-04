import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ValidationErrors, Validators } from '@angular/forms';

import { ColumnaTabla } from '../../../@theme/components/tabla-datos/tabla-datos.component';
import { AuthService } from '../../../auth/auth.service';
import { ProveedorItem, ProveedoresService } from '../proveedores/proveedores.service';
import { DetalleSellOut, FacturaFondo, FolioSellOut, FondosService } from './fondos.service';
import { descargarNotaSellOut } from './nota-sell-out-pdf';

function validarFolio(form: AbstractControl): ValidationErrors | null {
  const { fechaInicial, fechaFinal, matriz, mina } = form.value;
  if (fechaInicial && fechaFinal && fechaInicial > fechaFinal) {
    return { rango: true };
  }
  return matriz || mina ? null : { sucursales: true };
}

@Component({
  selector: 'ngx-fondos-comerciales',
  templateUrl: './fondos-comerciales.component.html',
  styleUrls: ['./fondos.component.scss'],
})
export class FondosComercialesComponent implements OnInit {
  readonly columnas: ColumnaTabla<FolioSellOut>[] = [
    { key: 'Folio', label: 'Folio' },
    { key: 'Descripcion', label: 'Descripción' },
    { key: 'Cantidad', label: 'Cantidad' },
    { key: 'Monto', label: 'Monto', format: 'moneda' },
    { key: 'FechaInicial', label: 'Inicio', format: 'fecha' },
    { key: 'FechaFinal', label: 'Fin', format: 'fecha' },
    { key: 'IdProveedor', label: 'Cve. proveedor' },
    { key: 'Proveedor', label: 'Proveedor' },
    { key: 'Usuario', label: 'Usuario' },
  ];
  readonly columnasDetalle: ColumnaTabla<DetalleSellOut>[] = [
    { key: 'Articulo', label: 'Código' },
    { key: 'DescripcionArticulo', label: 'Descripción' },
    { key: 'Departamento', label: 'Departamento' },
    { key: 'Familia', label: 'Familia' },
    { key: 'VentasMatriz', label: 'Ventas matriz' },
    { key: 'VentasSucursal', label: 'Ventas sucursal' },
    { key: 'VentasTotales', label: 'Ventas totales' },
    { key: 'Descuento', label: 'Descuento' },
    { key: 'TotalDescuento', label: 'Total descuento', format: 'moneda' },
  ];
  readonly folioForm = new FormGroup({
    archivo: new FormControl<File | null>(null, Validators.required),
    proveedor: new FormControl<number | null>(null, Validators.required),
    descripcion: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/)] }),
    fechaInicial: new FormControl('', { nonNullable: true, validators: Validators.required }),
    fechaFinal: new FormControl('', { nonNullable: true, validators: Validators.required }),
    matriz: new FormControl(true, { nonNullable: true }),
    mina: new FormControl(true, { nonNullable: true }),
  }, validarFolio);
  readonly factura = new FormControl(0, { nonNullable: true });
  proveedores: ProveedorItem[] = [];
  filtroProveedor = '';
  folios: FolioSellOut[] = [];
  detalle: DetalleSellOut[] = [];
  folioDetalle?: FolioSellOut;
  folioNota?: FolioSellOut;
  facturas: FacturaFondo[] = [];
  filtroFactura = '';
  cargandoProveedores = false;
  cargandoFolios = false;
  cargandoDetalle = false;
  cargandoFacturas = false;
  importando = false;
  generando = false;
  descargando = false;
  errorProveedores = '';
  errorFolios = '';
  errorDetalle = '';
  errorFacturas = '';
  errorImportacion = '';
  errorNota = '';
  confirmacionImportacion = '';
  confirmacionNota = '';
  private readonly notasConfirmadas = new Map<number, number>();
  private consultaFolios?: Promise<FolioSellOut[]>;

  constructor(
    private readonly fondos: FondosService,
    private readonly proveedoresApi: ProveedoresService,
    private readonly auth: AuthService,
  ) {}

  ngOnInit(): void {
    void this.cargarProveedores();
    void this.cargarFolios();
  }

  get proveedoresFiltrados(): ProveedorItem[] {
    const term = this.filtroProveedor.trim().toLocaleLowerCase();
    const seleccionado = this.folioForm.controls.proveedor.value;
    return this.proveedores.filter(item => item.Id === seleccionado ||
      [item.nombre, item.clave, String(item.Id)].some(campo => campo?.toLocaleLowerCase().includes(term)));
  }

  get facturasFiltradas(): FacturaFondo[] {
    const term = this.filtroFactura.trim().toLocaleLowerCase();
    return this.facturas.filter(item => item.Id === this.factura.value || item.Factura?.toLocaleLowerCase().startsWith(term));
  }

  async cargarProveedores(): Promise<void> {
    this.cargandoProveedores = true;
    this.errorProveedores = '';
    try {
      this.proveedores = await this.proveedoresApi.obtenerProveedores().toPromise();
    } catch {
      this.errorProveedores = 'No se pudieron cargar los proveedores.';
    } finally {
      this.cargandoProveedores = false;
    }
  }

  async cargarFolios(): Promise<void> {
    this.cargandoFolios = true;
    this.errorFolios = '';
    const consulta = this.fondos.folios().toPromise();
    this.consultaFolios = consulta;
    try {
      const folios = await consulta;
      if (this.consultaFolios === consulta) {
        this.folios = folios;
      }
    } catch {
      if (this.consultaFolios === consulta) {
        this.errorFolios = 'No se pudo cargar la lista de folios.';
      }
    } finally {
      if (this.consultaFolios === consulta) {
        this.cargandoFolios = false;
      }
    }
  }

  elegirArchivo(input: HTMLInputElement): void {
    this.folioForm.controls.archivo.setValue(input.files?.[0] ?? null);
    this.folioForm.controls.archivo.markAsTouched();
  }

  async importar(input: HTMLInputElement): Promise<void> {
    if (this.importando) {
      return;
    }
    this.folioForm.markAllAsTouched();
    this.errorImportacion = '';
    this.confirmacionImportacion = '';
    const { archivo, proveedor, descripcion, fechaInicial, fechaFinal, matriz, mina } = this.folioForm.getRawValue();
    if (this.folioForm.invalid) {
      return;
    }
    if (!/\.xlsx?$/i.test(archivo.name) || archivo.size === 0) {
      this.errorImportacion = 'Selecciona un archivo Excel válido.';
      return;
    }
    const sucursales = [matriz ? '1' : '', mina ? '2' : ''].filter(Boolean);
    this.importando = true;
    this.folioForm.disable();
    try {
      await this.fondos.importar({ archivo, proveedor, descripcion: descripcion.trim(), fechaInicial, fechaFinal, sucursales }).toPromise();
      this.confirmacionImportacion = 'Folio importado.';
      input.value = '';
      this.filtroProveedor = '';
      this.folioForm.reset();
      void this.cargarFolios();
    } catch (error) {
      this.errorImportacion = error instanceof Error ? error.message
        : 'No se pudo confirmar la importación. Actualiza la lista de folios antes de reenviarla.';
    } finally {
      this.folioForm.enable();
      this.importando = false;
    }
  }

  async verDetalle(folio: FolioSellOut): Promise<void> {
    if (this.cargandoDetalle) {
      return;
    }
    this.folioDetalle = folio;
    this.detalle = [];
    this.errorDetalle = '';
    this.cargandoDetalle = true;
    try {
      this.detalle = await this.fondos.detalle(folio.Folio).toPromise();
    } catch {
      this.errorDetalle = 'No se pudo cargar el detalle del folio.';
    } finally {
      this.cargandoDetalle = false;
    }
  }

  tieneNota(folio: FolioSellOut): boolean {
    return Boolean(folio.IdNotaCargo) || this.notasConfirmadas.has(folio.Folio);
  }

  idNota(folio: FolioSellOut): number {
    return folio.IdNotaCargo || this.notasConfirmadas.get(folio.Folio) || 0;
  }

  prepararNota(folio: FolioSellOut): void {
    this.folioNota = folio;
    this.confirmacionNota = '';
    this.errorNota = '';
    this.factura.reset();
    this.filtroFactura = '';
    void this.cargarFacturas();
  }

  async cargarFacturas(): Promise<void> {
    const sucursal = this.auth.getUser()?.IdSucursal;
    this.errorFacturas = '';
    this.facturas = [];
    if (!sucursal || !this.folioNota?.IdProveedor) {
      this.errorFacturas = 'No hay sucursal o proveedor para consultar las facturas.';
      return;
    }
    this.cargandoFacturas = true;
    try {
      this.facturas = await this.fondos.facturas(this.folioNota.IdProveedor, sucursal).toPromise();
    } catch {
      this.errorFacturas = 'No se pudieron cargar las facturas.';
    } finally {
      this.cargandoFacturas = false;
    }
  }

  async solicitarNota(): Promise<void> {
    const folio = this.folioNota;
    const usuario = this.auth.getUser()?.Id;
    if (!folio || this.generando || this.tieneNota(folio)) {
      return;
    }
    if (!usuario) {
      this.errorNota = 'Inicia sesión para solicitar una nota.';
      return;
    }
    this.generando = true;
    this.errorNota = '';
    try {
      const id = await this.fondos.generarNota(folio.Folio, this.factura.value, usuario).toPromise();
      this.notasConfirmadas.set(folio.Folio, id);
      this.folioNota = undefined;
      this.confirmacionNota = id ? 'Nota generada. Puedes descargar su PDF.' : 'Nota generada. El servicio no devolvió su identificador.';
      void this.cargarFolios();
    } catch (error) {
      this.errorNota = error instanceof Error ? error.message
        : 'No se pudo confirmar la nota. Actualiza los folios antes de solicitarla otra vez.';
    } finally {
      this.generando = false;
    }
  }

  async descargarPdf(folio: FolioSellOut): Promise<void> {
    const id = this.idNota(folio);
    if (!id || this.descargando) {
      return;
    }
    this.descargando = true;
    this.errorNota = '';
    try {
      const datos = await this.fondos.notaPdf(id).toPromise();
      await descargarNotaSellOut(id, datos);
    } catch (error) {
      this.errorNota = error instanceof Error ? error.message : 'No se pudo descargar el PDF de la nota.';
    } finally {
      this.descargando = false;
    }
  }
}
