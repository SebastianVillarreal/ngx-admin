import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { finalize } from 'rxjs/operators';

import { AuthService } from '../../auth/auth.service';
import { BancosService, MovimientoBanco } from './bancos.service';
import { prepararMovimientosCsv } from './movimientos-bancarios-csv';
import { ColumnaTabla } from '../../@theme/components/tabla-datos/tabla-datos.component';

interface ResultadoImportacion {
  leidos: number;
  insertados: number;
  omitidos: number;
  errores: number;
  sinConfirmar: number;
  detalles: string[];
}

@Component({
  selector: 'ngx-movimientos-bancarios',
  templateUrl: './movimientos-bancarios.component.html',
  styleUrls: ['./conciliacion.component.scss'],
})
export class MovimientosBancariosComponent implements OnInit, OnDestroy {
  readonly columnas: ColumnaTabla<MovimientoBanco>[] = [
    { key: 'Id', label: 'Id' },
    { key: 'Cuenta', label: 'Cuenta' },
    { key: 'Importe', label: 'Importe', format: 'moneda' },
    { key: 'Descripcion', label: 'Descripción' },
    { key: 'Referencia', label: 'Referencia' },
    { key: 'Cargo', label: 'Cargo/abono' },
    { key: 'Concepto', label: 'Concepto' },
    { key: 'ClabeBeneficiario', label: 'CLABE beneficiario' },
    { key: 'FechaMovimiento', label: 'Fecha movimiento' },
    { key: 'FechaRegistro', label: 'Fecha registro' },
    { key: 'Usuario', label: 'Usuario' },
  ];
  items: MovimientoBanco[] = [];
  loading = false;
  error = '';
  importando = false;
  errorImportacion = '';
  resultado?: ResultadoImportacion;
  private consulta?: Subscription;
  private activo = true;

  constructor(private readonly bancos: BancosService, private readonly auth: AuthService) {}

  ngOnInit(): void {
    this.cargar();
  }

  ngOnDestroy(): void {
    this.activo = false;
    this.consulta?.unsubscribe();
  }

  cargar(): void {
    this.consulta?.unsubscribe();
    this.loading = true;
    this.error = '';
    this.consulta = this.bancos.consultarMovimientos().pipe(
      finalize(() => { this.loading = false; }),
    ).subscribe({
      next: data => { this.items = data; },
      error: error => {
        this.error = error instanceof Error ? error.message : 'Error al consultar los movimientos bancarios.';
      },
    });
  }

  async importar(input: HTMLInputElement): Promise<void> {
    if (this.importando) {
      return;
    }
    this.errorImportacion = '';
    this.resultado = undefined;
    const archivo = input.files?.[0];
    const usuario = this.auth.getUser()?.Id;
    if (!archivo || !/\.csv$/i.test(archivo.name)) {
      this.errorImportacion = 'Selecciona un archivo CSV.';
      return;
    }
    if (!usuario) {
      this.errorImportacion = 'Inicia sesión para importar movimientos.';
      return;
    }

    this.importando = true;
    try {
      const bytes = await archivo.arrayBuffer();
      let texto: string;
      try {
        texto = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      } catch {
        texto = new TextDecoder('windows-1252').decode(bytes);
      }
      const { leidos, movimientos, errores } = prepararMovimientosCsv(texto, String(usuario));
      const resultado: ResultadoImportacion = {
        leidos, insertados: 0, omitidos: 0, errores: errores.length, sinConfirmar: 0, detalles: errores,
      };

      for (const [indice, movimiento] of movimientos.entries()) {
        if (!this.activo) {
          break;
        }
        try {
          const respuesta = await this.bancos.insertarMovimiento(movimiento.datos).toPromise();
          if (typeof respuesta?.success !== 'boolean') {
            throw new Error('Respuesta sin confirmación.');
          }
          if (respuesta.success) {
            resultado.insertados++;
          } else {
            resultado.errores++;
            resultado.detalles.push('Línea ' + movimiento.linea + ': '
              + (respuesta.message || 'No se insertó el movimiento.'));
          }
        } catch {
          resultado.sinConfirmar = 1;
          resultado.omitidos = movimientos.length - indice - 1;
          resultado.detalles.push('Línea ' + movimiento.linea
            + ': la API no confirmó la inserción. Verifica el listado antes de volver a enviar esa línea.');
          break;
        }
      }

      this.resultado = resultado;
      if (movimientos.length) {
        input.value = '';
      }
      if (this.activo && (resultado.insertados || resultado.sinConfirmar)) {
        this.cargar();
      }
    } catch (error) {
      this.errorImportacion = error instanceof Error ? error.message : 'No se pudo leer el archivo CSV.';
    } finally {
      this.importando = false;
    }
  }
}
