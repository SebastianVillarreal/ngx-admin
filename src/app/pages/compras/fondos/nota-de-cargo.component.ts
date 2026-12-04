import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';

import { ColumnaTabla } from '../../../@theme/components/tabla-datos/tabla-datos.component';
import { AuthService } from '../../../auth/auth.service';
import { AportacionFondo, CompradorFondo, FondosService, NotaParaFondo } from './fondos.service';

@Component({
  selector: 'ngx-nota-de-cargo-fondo',
  templateUrl: './nota-de-cargo.component.html',
  styleUrls: ['./fondos.component.scss'],
})
export class NotaDeCargoComponent implements OnInit {
  readonly columnas: ColumnaTabla<AportacionFondo>[] = [
    { key: 'TipoMovimiento', label: 'Mov.' },
    { key: 'FolioMovimiento', label: 'Folio' },
    { key: 'FechaAfectacion', label: 'Fecha', format: 'fecha' },
    { key: 'Sucursal', label: 'Sucursal' },
    { key: 'IdProveedor', label: 'Cve. proveedor' },
    { key: 'Proveedor', label: 'Proveedor' },
    { key: 'Comentarios', label: 'Comentarios' },
    { key: 'Comprador', label: 'Comprador' },
    { key: 'Concepto', label: 'Concepto' },
    { key: 'Valor', label: 'Valor', format: 'moneda' },
  ];
  readonly folio = new FormControl('', { nonNullable: true, validators: [Validators.required] });
  readonly registro = new FormGroup({
    comprador: new FormControl<number | null>(null, Validators.required),
    comentarios: new FormControl('', { nonNullable: true }),
  });
  readonly moneda = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
  nota?: NotaParaFondo;
  valor = 0;
  compradores: CompradorFondo[] = [];
  aportaciones: AportacionFondo[] = [];
  buscando = false;
  guardando = false;
  cargandoCompradores = false;
  cargandoAportaciones = false;
  errorCompradores = '';
  errorAportaciones = '';
  errorBusqueda = '';
  errorRegistro = '';
  mensaje = '';
  private consultaAportaciones?: Promise<AportacionFondo[]>;

  constructor(private readonly fondos: FondosService, private readonly auth: AuthService) {}

  ngOnInit(): void {
    void this.cargarCompradores();
    void this.cargarAportaciones();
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

  async cargarAportaciones(): Promise<void> {
    this.cargandoAportaciones = true;
    this.errorAportaciones = '';
    const consulta = this.fondos.aportaciones().toPromise();
    this.consultaAportaciones = consulta;
    try {
      const aportaciones = await consulta;
      if (this.consultaAportaciones === consulta) {
        this.aportaciones = aportaciones;
      }
    } catch {
      if (this.consultaAportaciones === consulta) {
        this.errorAportaciones = 'No se pudo cargar la lista de aportaciones.';
      }
    } finally {
      if (this.consultaAportaciones === consulta) {
        this.cargandoAportaciones = false;
      }
    }
  }

  async buscar(): Promise<void> {
    if (this.buscando || this.guardando) {
      return;
    }
    const folio = this.folio.value.trim();
    this.errorBusqueda = '';
    this.errorRegistro = '';
    this.mensaje = '';
    this.nota = undefined;
    if (!folio) {
      this.errorBusqueda = 'Captura el número de nota.';
      return;
    }
    this.buscando = true;
    try {
      const nota = await this.fondos.notaPorFolio(folio).toPromise();
      const valor = Number(String(nota?.Monto ?? '').replace(/[$,\s]/g, ''));
      if (!nota?.Fecha || !nota.IdNota || !nota.Proveedor || !Number.isFinite(valor) || valor === 0) {
        this.errorBusqueda = 'No se encontró una nota con fecha, proveedor e importe válidos.';
      } else {
        this.nota = nota;
        this.valor = valor;
      }
    } catch (error) {
      this.errorBusqueda = error instanceof Error ? error.message : 'No se pudo consultar la nota.';
    } finally {
      this.buscando = false;
    }
  }

  async guardar(): Promise<void> {
    if (!this.nota || this.guardando || this.buscando) {
      return;
    }
    this.registro.markAllAsTouched();
    this.errorRegistro = '';
    const { comprador, comentarios } = this.registro.getRawValue();
    const usuario = this.auth.getUser()?.Id;
    if (!comprador || !usuario) {
      this.errorRegistro = !comprador ? 'Selecciona el comprador.' : 'Inicia sesión para registrar la aportación.';
      return;
    }
    const fecha = this.nota.Fecha.trim().replace(/^(\d{2})\/(\d{2})\/(\d{4})$/, '$3-$2-$1');
    this.guardando = true;
    try {
      await this.fondos.registrarAportacion({
        Folio: this.nota.IdNota,
        FechaAfectacion: fecha,
        Valor: this.valor,
        IdComprador: comprador,
        Comentarios: comentarios.trim(),
        IdUsuario: usuario,
      }).toPromise();
      this.mensaje = 'Aportación registrada.';
      this.nota = undefined;
      this.registro.reset();
      void this.cargarAportaciones();
    } catch (error) {
      this.errorRegistro = error instanceof Error ? error.message
        : 'No se pudo confirmar la aportación. Actualiza la lista antes de reenviarla.';
    } finally {
      this.guardando = false;
    }
  }
}
