import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { forkJoin, Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { environment } from '../../../../environments/environment';

export interface CompradorFondo {
  Id: number;
  NombreUsuario: string;
}

export interface ResumenFondo {
  IdComprador: number;
  NombreUsuario: string;
  TotalAbonos: number;
  TotalCargos: number;
  Resto: number;
  Porcentaje: number;
}

export interface FondoProveedor {
  IdProveedor: number;
  NombreProveedor: string;
  Abonos: number;
  Cargos: number;
  Total: number;
}

export interface BalanceFondo {
  Concepto: string;
  MontoCargo: number | null;
  MontoAbono: number | null;
  Fecha: string;
}

export interface FolioSellOut {
  Folio: number;
  IdProveedor: number;
  Descripcion: string;
  Cantidad: number;
  Monto: number;
  FechaInicial: string;
  FechaFinal: string;
  Proveedor: string;
  Usuario: string;
  IdNotaCargo?: number;
}

export interface DetalleSellOut {
  Articulo: string;
  DescripcionArticulo: string;
  Departamento: string;
  Familia: string;
  VentasMatriz: number;
  VentasSucursal: number;
  VentasTotales: number;
  Descuento: number;
  TotalDescuento: number;
}

export interface FacturaFondo {
  Id: number;
  Factura: string;
}

export interface NotaParaFondo {
  Fecha: string;
  IdNota: number;
  Monto: string;
  Proveedor: string;
}

export interface AportacionFondo {
  TipoMovimiento: string;
  FolioMovimiento: string;
  FechaAfectacion: string;
  Sucursal: number;
  IdProveedor: number;
  Proveedor: string;
  Comentarios: string;
  Comprador: string;
  Concepto: string;
  Valor: number;
}

interface RegistroFolio {
  archivo: File;
  descripcion: string;
  fechaInicial: string;
  fechaFinal: string;
  proveedor: number;
  sucursales: string[];
}

interface RegistroAportacion {
  FechaAfectacion: string;
  Folio: number;
  Valor: number;
  IdComprador: number;
  Comentarios: string;
  IdUsuario: number;
}

interface NotaSellOut {
  IdNotaCargo: number;
}

interface CabeceraPdf {
  Factura: string;
  Concepto: string;
  Fecha: string;
  Proveedor: string;
  Usuario: string;
}

interface RenglonPdf {
  Id: number;
  Codigo: string;
  Descripcion: string;
  Cantidad: number;
  PrecioFactura: number;
  Diferencia: number;
  TotalRenglon: number;
}

interface TotalesPdf {
  SubTotal: number;
  Iva: number;
  Ieps: number;
  Total: number;
}

export interface DatosNotaPdf {
  cabecera: CabeceraPdf;
  renglones: RenglonPdf[];
  totales: TotalesPdf[];
}

interface Respuesta<T> {
  success?: boolean;
  Success?: boolean;
  message?: string;
  Message?: string;
  response?: { data?: T };
}

function validar<T>(payload: Respuesta<T>, operacion: string, escritura = false): T | undefined {
  const ok = payload?.success ?? payload?.Success;
  if (ok === false || (escritura && ok !== true)) {
    throw new Error(payload?.message || payload?.Message || operacion);
  }
  return payload?.response?.data;
}

@Injectable({ providedIn: 'root' })
export class FondosService {
  constructor(private readonly http: HttpClient) {}

  compradores(): Observable<CompradorFondo[]> {
    return this.consultarLista('COM_GetCompradores');
  }

  resumen(): Observable<ResumenFondo[]> {
    return this.consultarLista('COM_GetResumenFondosPorComprador');
  }

  proveedores(idComprador: number): Observable<FondoProveedor[]> {
    return this.consultarLista('COM_GetDetalleFondosPorProveedorComprador', { idComprador });
  }

  balance(pIdProveedor: number, pIdComprador: number): Observable<BalanceFondo[]> {
    return this.consultarLista<BalanceFondo>('COM_GetBalanceFondosProveedorComprador', {
      pIdProveedor, pIdComprador,
    }).pipe(map(items => items.map(item => ({
      ...item,
      MontoCargo: this.importeBalance(item.MontoCargo),
      MontoAbono: this.importeBalance(item.MontoAbono),
    }))));
  }

  folios(): Observable<FolioSellOut[]> {
    return this.consultarLista('COM_GetFoliosAportacionesSellOut');
  }

  detalle(pFolio: number): Observable<DetalleSellOut[]> {
    return this.consultarLista('COM_GetDetalleAportacionesSellOut', { pFolio });
  }

  importar(folio: RegistroFolio): Observable<void> {
    const form = new FormData();
    form.append('action', 'upload');
    form.append('file', folio.archivo, folio.archivo.name);
    form.append('fecha_inicio', folio.fechaInicial);
    form.append('fecha_fin', folio.fechaFinal);
    form.append('proveedor', String(folio.proveedor));
    form.append('folio_descripcion', folio.descripcion);
    folio.sucursales.forEach(id => form.append('sucursales[]', id));
    return this.enviar<unknown>('COM_ImportarFolioSellOut', form).pipe(map(payload => {
      validar(payload, 'No se pudo importar el folio.', true);
    }));
  }

  facturas(IdProveedor: number, IdSucursal: number): Observable<FacturaFondo[]> {
    return this.enviar<FacturaFondo[]>('GetRemisionesCombo', { IdProveedor, IdSucursal }).pipe(
      map(payload => validar(payload, 'No se pudieron consultar las facturas.') ?? []),
    );
  }

  generarNota(folio: number, factura: number, usuario: number): Observable<number> {
    return this.enviar<NotaSellOut>('COM_GenerarNotaCargoSellOut', {
      Folio: String(folio),
      Usuario: String(usuario),
      IdFactura: String(factura),
    }).pipe(map(payload => {
      const nota = validar(payload, 'No se pudo generar la nota.', true);
      return nota?.IdNotaCargo ?? 0;
    }));
  }

  notaPdf(Id: number): Observable<DatosNotaPdf> {
    return forkJoin({
      cabecera: this.enviar<CabeceraPdf[]>('GetNotaCargoById', { Id }),
      renglones: this.enviar<RenglonPdf[]>('GetDetalleNotaCargo', { Id }),
      totales: this.http.get<Respuesta<TotalesPdf[]>>(environment.apiBase + '/GetTotalesNotaCargo', {
        params: { id_nota: Id },
      }),
    }).pipe(map(datos => {
      const cabecera = validar(datos.cabecera, 'No se pudo consultar la nota.')?.[0];
      if (!cabecera) {
        throw new Error('No se encontró la nota para descargar.');
      }
      return {
        cabecera,
        renglones: validar(datos.renglones, 'No se pudo obtener el detalle de la nota.') ?? [],
        totales: validar(datos.totales, 'No se pudieron obtener los totales de la nota.') ?? [],
      };
    }));
  }

  notaPorFolio(pFolioMov: string): Observable<NotaParaFondo | undefined> {
    return this.consultarLista<NotaParaFondo>('COM_GetDetalleNotaCargoPorFolio', { pFolioMov }).pipe(
      map(items => items[0]),
    );
  }

  aportaciones(): Observable<AportacionFondo[]> {
    return this.consultarLista('COM_GetListadoFondos');
  }

  registrarAportacion(aportacion: RegistroAportacion): Observable<void> {
    return this.enviar<string | { Mensaje?: string }>('COM_InsertNotaCargoFondo', aportacion).pipe(map(payload => {
      const respuesta = validar(payload, 'No se pudo registrar la aportación.');
      const mensaje = typeof respuesta === 'string' ? respuesta : respuesta?.Mensaje;
      if (mensaje?.trim().toLowerCase() !== 'ok') {
        throw new Error(payload?.message || payload?.Message || 'No se pudo registrar la aportación.');
      }
    }));
  }

  private consultarLista<T>(
    endpoint: string, params: Record<string, string | number> = {},
  ): Observable<T[]> {
    return this.http.get<Respuesta<T[]>>(environment.apiBase + '/' + endpoint, { params }).pipe(
      map(payload => validar(payload, 'No se pudo completar la consulta.') ?? []),
    );
  }

  private enviar<T>(endpoint: string, body: object): Observable<Respuesta<T>> {
    return this.http.post<Respuesta<T>>(environment.apiBase + '/' + endpoint, body);
  }

  private importeBalance(valor: string | number | null): number | null {
    if (valor == null || valor === '') {
      return null;
    }
    const importe = Number(String(valor).replace(/[$,\s]/g, ''));
    return Number.isFinite(importe) ? importe : null;
  }
}
