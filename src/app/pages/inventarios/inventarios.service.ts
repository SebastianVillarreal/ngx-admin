import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { environment } from '../../../environments/environment';

export interface TipoMovimientoResponseItem {
  Id: number;
  Nombre: string;
  Clave: string;
  NombreTipo: string | null;
  Tipo: number;
  NombreEstatus: string | null;
}

interface TipoMovimientosApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: TipoMovimientoResponseItem[];
  };
}

interface InsertMovimientoRecord {
  Id: number;
  Folio?: number;
}

interface InsertMovimientoApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: InsertMovimientoRecord[];
  };
}

export interface InsertMovimientoPayload {
  IdSucursal: number;
  TipoMovimiento: string;
  UsuarioEntrega: number;
  ClaveProveedor: number;
  Referencia: string;
  Nota: string;
}

export interface InsertMovimientoResult {
  id: number;
  folio: number;
}

export interface InsertRenglonMovimientoPayload {
  IdSucursal: string;
  Folio: string;
  Tipo: string;
  Articulo: string;
  Precio: string;
  Cantidad: string;
  IdMovimiento: string;
}

interface InsertRenglonMovimientoApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: Array<Record<string, unknown>>;
  };
}

export interface AutocompleteArticuloOption {
  value: string;
  label: string;
}

interface AutocompleteArticulosApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: AutocompleteArticuloOption[];
  };
}

export interface ExistenciaArticulo {
  Codigo: string;
  Descripcion: string;
  UMedida: string;
  Existencia: number;
  Costo: number;
  CantidadCaja?: number;
}

interface ExistenciaArticuloApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: ExistenciaArticulo;
  };
}

export interface GetRenglonesMovimientoPayload {
  Folio: string;
  Tipo: string;
  IdSucursal: string;
  Historico: string;
  IdMovimiento?: string;
}

export interface RenglonMovimiento {
  Id: number;
  Articulo: string;
  Descripcion: string;
  Cantidad: number;
}

interface RenglonesMovimientoApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: RenglonMovimiento[];
  };
}

export interface VerificadorInventarioPayload {
  Codigo: string;
  IdSucursal: string;
  FechaInicial: string;
  FechaFinal: string;
}

export interface VerificadorInventarioRecord {
  Descripcion: string;
  InventarioInicial: number;
  Ventas: number;
  SalidaSeparado: number;
  Entradas: number;
  EntradasTraspaso: number;
  DevolucionesVenta: number;
  SalidasDevolucion: number;
  Existencia: number;
  TotalEntradas: number;
  SalidasTraspaso: number;
  SalidasMermas: number;
  SalidasConsumo: number;
  SalidasConversion: number;
  SalidaEspecial: number;
  EntradasConversion: number;
  EntradaEspecial: number;
  TotalSalidas: number;
  AjustePositivo: number;
  AjusteNegativo: number;
  SalidaCancelacionEntrada: number;
  Compras: number;
  Pruebas: number;
  AjusteSalidaTraspaso: number;
  AjusteEntradaTraspaso: number;
  EntradaCancelacionSeparado: number;
  EntradaMermaSucursal: number;
}

interface VerificadorInventarioApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: VerificadorInventarioRecord[];
  };
}

export interface MovimientosSinAfectarPayload {
  IdSucursal: string;
  Tipo: string;
}

export interface MovimientoSinAfectar {
  Id: number;
  Folio: number;
  TipoMovimiento: string;
  Movimiento?: string;
  NombreSucursal: string;
  IdSucursal: number;
  Fecha: string;
}

interface MovimientosSinAfectarApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: MovimientoSinAfectar[];
  };
}

export interface UpdateCantidadRenglonPayload {
  Articulo: string;
  Cantidad: string;
  Folio: string;
  Tipo: string;
  IdSucursal: string;
  Id: string;
}

interface UpdateCantidadRenglonApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
}

export interface AutorizarMovimientoPayload {
  Folio: string;
  TipoMovimiento: string;
  UsuarioEntrega: string;
  IdSucursal: string;
  Fecha: string;
}

interface AutorizarMovimientoApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
}

export interface HistoricoMovimientosPayload {
  Fecha: string;
  FechaFin: string;
  IdSucursal: string;
  TipoMovimiento: string;
}

export interface HistoricoMovimiento {
  Id: number;
  IdSucursal: number;
  NombreSucursal: string | null;
  Folio: number;
  Fecha: string;
  TipoMovimiento: string;
  Referencia: string | null;
  NombreEstatus: string | null;
}

interface HistoricoMovimientosApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: HistoricoMovimiento[];
  };
}

export interface MovimientosTipoPayload {
  IdSucursal: string;
  Tipo: string;
  Fecha: string;
  FechaFin: string;
}

export interface MovimientoTipoItem {
  Id: number;
  IdSucursal: number;
  Sucursal: string;
  TipoMovimeinto: string;
  Folio: number;
  Estatus: string;
  IdEstatus: number;
  FechaCreacion: string;
  FechaAutorizacion: string;
  FechaAfectacion: string;
  ClaveProveedor: string;
  Referencia: string;
  UsuarioAutoriza: string;
  Comentarios: string;
}

interface MovimientosTipoApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: MovimientoTipoItem[];
  };
}

export interface CodigoAjusteItem {
  Codigo: string;
  Cantidad: string;
}

export interface ImportarCodigosAjustePayload {
  Codigos: CodigoAjusteItem[];
  FechaInventario: string;
}

export interface ImportarCodigosAjusteResponse {
  Codigo: string;
  Descripcion: string;
  Teorico: number;
  Fisico: number;
  Diferencia: number;
}

export interface AplicarAjustesPorListaPayload {
  Codigos: Array<{
    Codigo: string;
    Cantidad: string;
    Teorico: string | number;
  }>;
}

interface AplicarAjustesPorListaApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
}

interface ImportarCodigosAjusteApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: ImportarCodigosAjusteResponse[];
  };
}

@Injectable({ providedIn: 'root' })
export class InventariosService {
  private readonly tipoMovimientosEndpoint = `${environment.apiBase}/GetTipoMovimientos`;
  private readonly insertMovimientoEndpoint = `${environment.apiBase}/InsertMovimiento`;
  private readonly insertRenglonMovimientoEndpoint = `${environment.apiBase}/InsertRenglonMovimiento`;
  private readonly autocompleteArticulosEndpoint = `${environment.apiBase}/AutocompleteArticulos`;
  private readonly existenciaArticuloEndpoint = `${environment.apiBase}/GetExistencia`;
  private readonly renglonesMovimientoEndpoint = `${environment.apiBase}/GetRenglonesMovimiento`;
  private readonly verificadorInventarioEndpoint = `${environment.apiBase}/GetVerificadorInventario`;
  private readonly movimientosSinAfectarEndpoint = `${environment.apiBase}/GetMovimientosSinAfectar`;
  private readonly updateCantidadRenglonEndpoint = `${environment.apiBase}/UpdateCantidadRenglonMov`;
  private readonly autorizarMovimientoEndpoint = `${environment.apiBase}/AutorizarMovimiento`;
  private readonly historicoMovimientosEndpoint = `${environment.apiBase}/GetHistoricoMovimientos`;
  private readonly movimientosTipoEndpoint = `${environment.apiBase}/GetMovimientosTipo`;
  private readonly cargarCodigosAjusteEndpoint = `${environment.apiBase}/INV_CargarCodigosAjuste`;
  private readonly aplicarAjustesPorListaEndpoint = `${environment.apiBase}/INV_AplicarAjustesPorLista`;

  constructor(private readonly http: HttpClient) {}

  fetchTipoMovimientos(tipoMovimiento: string): Observable<TipoMovimientoResponseItem[]> {
    const payload = { TipoMovimiento: tipoMovimiento };
    return this.http.post<TipoMovimientosApiResponse>(this.tipoMovimientosEndpoint, payload).pipe(
      map((res) => res.response?.data ?? []),
      catchError((error) => {
        console.error('GetTipoMovimientos error', error);
        return throwError(() => new Error('No se pudieron obtener los tipos de movimiento.'));
      }),
    );
  }

  insertMovimiento(payload: InsertMovimientoPayload): Observable<InsertMovimientoResult> {
    return this.http.post<InsertMovimientoApiResponse>(this.insertMovimientoEndpoint, payload).pipe(
      map((res) => {
        const record = res.response?.data?.[0];
        return {
          id: record?.Id ?? 0,
          folio: record?.Folio ?? 0,
        };
      }),
      catchError((error) => {
        console.error('InsertMovimiento error', error);
        return throwError(() => new Error('No se pudo registrar el movimiento.'));
      }),
    );
  }

  insertRenglonMovimiento(payload: InsertRenglonMovimientoPayload): Observable<Record<string, unknown> | null> {
    return this.http.post<InsertRenglonMovimientoApiResponse>(this.insertRenglonMovimientoEndpoint, payload).pipe(
      map((res) => res.response?.data?.[0] ?? null),
      catchError((error) => {
        console.error('InsertRenglonMovimiento error', error);
        return throwError(() => new Error('No se pudo registrar el detalle del movimiento.'));
      }),
    );
  }

  autocompleteArticulos(term: string, top = 15): Observable<AutocompleteArticuloOption[]> {
    const params = new HttpParams().set('term', term).set('top', String(top));
    return this.http.get<AutocompleteArticulosApiResponse>(this.autocompleteArticulosEndpoint, { params }).pipe(
      map((res) => res.response?.data ?? []),
      catchError((error) => {
        console.error('AutocompleteArticulos error', error);
        return throwError(() => new Error('No se pudo buscar artículos.'));
      }),
    );
  }

  obtenerExistenciaArticulo(articulo: string, idSucursal: string): Observable<ExistenciaArticulo | null> {
    const payload = {
      Articulo: articulo,
      IdSucursal: idSucursal,
    };
    return this.http.post<ExistenciaArticuloApiResponse>(this.existenciaArticuloEndpoint, payload).pipe(
      map((res) => res.response?.data ?? null),
      catchError((error) => {
        console.error('GetExistencia error', error);
        return throwError(() => new Error('No se pudo obtener la información del artículo.'));
      }),
    );
  }

  fetchRenglonesMovimiento(payload: GetRenglonesMovimientoPayload): Observable<RenglonMovimiento[]> {
    return this.http.post<RenglonesMovimientoApiResponse>(this.renglonesMovimientoEndpoint, payload).pipe(
      map((res) => res.response?.data ?? []),
      catchError((error) => {
        console.error('GetRenglonesMovimiento error', error);
        return throwError(() => new Error('No se pudieron obtener los renglones del movimiento.'));
      }),
    );
  }

  obtenerVerificadorInventario(payload: VerificadorInventarioPayload): Observable<VerificadorInventarioRecord | null> {
    return this.http.post<VerificadorInventarioApiResponse>(this.verificadorInventarioEndpoint, payload).pipe(
      map((res) => res.response?.data?.[0] ?? null),
      catchError((error) => {
        console.error('GetVerificadorInventario error', error);
        return throwError(() => new Error('No se pudo obtener la información del verificador.'));
      }),
    );
  }

  fetchMovimientosSinAfectar(payload: MovimientosSinAfectarPayload): Observable<MovimientoSinAfectar[]> {
    return this.http.post<MovimientosSinAfectarApiResponse>(this.movimientosSinAfectarEndpoint, payload).pipe(
      map((res) => res.response?.data ?? []),
      catchError((error) => {
        console.error('GetMovimientosSinAfectar error', error);
        return throwError(() => new Error('No se pudieron obtener los movimientos.'));
      }),
    );
  }

  actualizarCantidadRenglon(payload: UpdateCantidadRenglonPayload): Observable<void> {
    return this.http.post<UpdateCantidadRenglonApiResponse>(this.updateCantidadRenglonEndpoint, payload).pipe(
      map(() => undefined),
      catchError((error) => {
        console.error('UpdateCantidadRenglonMov error', error);
        return throwError(() => new Error('No se pudo actualizar la cantidad.'));
      }),
    );
  }

  autorizarMovimiento(payload: AutorizarMovimientoPayload): Observable<void> {
    return this.http.post<AutorizarMovimientoApiResponse>(this.autorizarMovimientoEndpoint, payload).pipe(
      map(() => undefined),
      catchError((error) => {
        console.error('AutorizarMovimiento error', error);
        return throwError(() => new Error('No se pudo autorizar el movimiento.'));
      }),
    );
  }

  fetchHistoricoMovimientos(payload: HistoricoMovimientosPayload): Observable<HistoricoMovimiento[]> {
    return this.http.post<HistoricoMovimientosApiResponse>(this.historicoMovimientosEndpoint, payload).pipe(
      map((res) => res.response?.data ?? []),
      catchError((error) => {
        console.error('GetHistoricoMovimientos error', error);
        return throwError(() => new Error('No se pudo consultar el histórico de movimientos.'));
      }),
    );
  }

  fetchMovimientosTipo(payload: MovimientosTipoPayload): Observable<MovimientoTipoItem[]> {
    return this.http.post<MovimientosTipoApiResponse>(this.movimientosTipoEndpoint, payload).pipe(
      map((res) => res.response?.data ?? []),
      catchError((error) => {
        console.error('GetMovimientosTipo error', error);
        return throwError(() => new Error('No se pudo consultar el reporte de movimientos.'));
      }),
    );
  }

  cargarCodigosAjuste(payload: ImportarCodigosAjustePayload): Observable<ImportarCodigosAjusteResponse[]> {
    return this.http.post<ImportarCodigosAjusteApiResponse>(this.cargarCodigosAjusteEndpoint, payload).pipe(
      map((res) => res.response?.data ?? []),
      catchError((error) => {
        console.error('INV_CargarCodigosAjuste error', error);
        return throwError(() => new Error('No se pudo procesar el archivo de inventario físico.'));
      }),
    );
  }

  aplicarAjustesPorLista(payload: AplicarAjustesPorListaPayload): Observable<void> {
    return this.http.post<AplicarAjustesPorListaApiResponse>(this.aplicarAjustesPorListaEndpoint, payload).pipe(
      map(() => undefined),
      catchError((error) => {
        console.error('INV_AplicarAjustesPorLista error', error);
        return throwError(() => new Error('No se pudo aplicar el ajuste físico.'));
      }),
    );
  }
}
