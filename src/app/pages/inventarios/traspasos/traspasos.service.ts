import { environment } from '../../../../environments/environment';
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

export interface NuevoTraspasoPayload {
  SucursalOrigen: number;
  SucursalDestino: number;
  Usuario: string;
  Referencia: string;
}

export interface NuevoTraspasoMetadata {
  IdEntrada: number;
  IdSalida: number;
  FolioEntrada: number;
  FolioSalida: number;
}

interface NuevoTraspasoApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: NuevoTraspasoMetadata;
  };
}

export interface InsertRenglonTraspasoPayload {
  FolioSalida: number;
  IdSalida: number;
  FolioEntrada: number;
  IdEntrada: number;
  Codigo: string;
  Cantidad: number;
  Origen: number;
  Destino: number;
}

interface InsertRenglonTraspasoApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: number;
  };
}

export interface DetalleTraspasoItem {
  Id: number;
  Codigo: string;
  Descripcion: string;
  Familia: string;
  Departamento: string;
  Cantidad: number;
  CantidadRecibida: number;
  UnidadMedida: string;
}

interface DetalleTraspasoApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: DetalleTraspasoItem[];
  };
}

export interface FinalizarTraspasoPayload {
  Salida: string;
  Entrada: string;
}

interface FinalizarTraspasoApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: number;
  };
}

export interface TraspasoPendiente {
  Id: number;
  Origen: string;
  Folio: number;
  FechaElaboracion: string;
}

interface TraspasosPendientesApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: TraspasoPendiente[];
  };
}

export interface ActualizarCantidadRecibidaPayload {
  IdRenglon: string;
  CantidadRecibida: string;
}

interface ActualizarCantidadRecibidaApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
}

export interface RecibirTraspasoPayload {
  IdMovimiento: string;
  Usuario: string;
}

interface RecibirTraspasoApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: number;
  };
}

export interface TraspasoEnTransito {
  Id: number;
  Tipo: string;
  Folio: number;
  FechaEnvio: string;
  UsuarioEnvia: string;
  SucursalDestino: string;
}

interface TraspasosEnTransitoApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: TraspasoEnTransito[];
  };
}

export interface TraspasoEnviado {
  Id: number;
  Folio: number;
  Movimiento: string;
  Fecha: string;
  Referencia: string;
  FolioEntrada: string;
  SucursalDestino: string;
  EstatusDestino: string;
  EstatusOrigen: string;
  FechaEntrada: string;
}

interface TraspasosEnviadosApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: TraspasoEnviado[];
  };
}

export interface TraspasoConDiferencia {
  Codigo: string;
  Descripcion: string;
  CantidadSalida: number;
  CantidadEntrada: number;
  Diferencia: number;
  FolioSalida: number;
  FolioEntrada: number;
  FechaEntrada: string;
  FechaSalida: string;
}

interface TraspasosConDiferenciaApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: TraspasoConDiferencia[];
  };
}

export interface ExistenciaInventario {
  Fecha: string;
  Codigo: string;
  Cantidad: number;
  Descripcion: string;
  Familia: string;
  Departamento: string;
}

export interface ExistenciaHoyItem {
  TotalEntradas: number;
  TotalSalidas: number;
  ExistenciaHoy: number;
  Codigo: string;
  Descripcion: string;
  Familia: string;
  Departamento: string;
  Cantidad: number;
  UnidadMedida: string;
}

interface ExistenciasInventarioApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: ExistenciaInventario[];
  };
}

interface ExistenciaHoyApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: ExistenciaHoyItem[];
  };
}

export interface ExistenciaNegativaItem {
  Codigo: string;
  Descripcion: string;
  Cantidad: number;
  Existencia: number;
  Departamento: string;
  Familia: string;
}

interface ExistenciasNegativasApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: ExistenciaNegativaItem[];
  };
}

@Injectable({ providedIn: 'root' })
export class TraspasosService {
  private readonly nuevoTraspasoEndpoint = `${environment.apiBase}/INV_NuevoTraspaso`;
  private readonly insertRenglonEndpoint = `${environment.apiBase}/INV_InsertRenglonTraspaso`;
  private readonly detalleEndpoint = `${environment.apiBase}/GetDetalleTraspasosEnTransito`;
  private readonly finalizarEndpoint = `${environment.apiBase}/INV_EnviarTraspaso`;
  private readonly pendientesEndpoint = `${environment.apiBase}/INV_GetTraspasosPendientesRecibir`;
  private readonly actualizarCantidadEndpoint = `${environment.apiBase}/INV_UpdateCantidadRecibidaTraspaso`;
  private readonly recibirTraspasoEndpoint = `${environment.apiBase}/INV_RecibirTraspaso`;
  private readonly traspasosEnTransitoEndpoint = `${environment.apiBase}/GetTraspasosEnTransito`;
  private readonly traspasosEnviadosEndpoint = `${environment.apiBase}/GetTraspasosEnviados`;
  private readonly traspasosConDiferenciaEndpoint = `${environment.apiBase}/GetDiferenciasTraspasos`;
  private readonly existenciasEndpoint = `${environment.apiBase}/INV_GetFechasCierre`;
  private readonly existenciaHoyEndpoint = `${environment.apiBase}/GetExistenciaHoy`;
  private readonly existenciasNegativasEndpoint = `${environment.apiBase}/GetExistenciasNegativas`;

  constructor(private readonly http: HttpClient) {}

  generarTraspaso(payload: NuevoTraspasoPayload): Observable<NuevoTraspasoMetadata> {
    return this.http.post<NuevoTraspasoApiResponse>(this.nuevoTraspasoEndpoint, payload).pipe(
      map((res) => {
        const data = res.response?.data;
        if (!res.success || !data) {
          throw new Error(res.message || 'No se pudo generar el traspaso.');
        }
        return data;
      }),
      catchError((error) => {
        console.error('INV_NuevoTraspaso error', error);
        const message = error?.message || 'No se pudo generar el traspaso.';
        return throwError(() => new Error(message));
      }),
    );
  }

  insertarRenglonTraspaso(payload: InsertRenglonTraspasoPayload): Observable<number> {
    return this.http.post<InsertRenglonTraspasoApiResponse>(this.insertRenglonEndpoint, payload).pipe(
      map((res) => {
        const data = res.response?.data;
        if (!res.success || data == null) {
          throw new Error(res.message || 'No se pudo agregar el renglón.');
        }
        return data;
      }),
      catchError((error) => {
        console.error('INV_InsertRenglonTraspaso error', error);
        const message = error?.message || 'No se pudo agregar el renglón.';
        return throwError(() => new Error(message));
      }),
    );
  }

  obtenerDetalleTraspaso(idSalida: number): Observable<DetalleTraspasoItem[]> {
    const params = new HttpParams().set('id_movimiento', String(idSalida));
    return this.http.get<DetalleTraspasoApiResponse>(this.detalleEndpoint, { params }).pipe(
      map((res) => res.response?.data ?? []),
      catchError((error) => {
        console.error('GetDetalleTraspasosEnTransito error', error);
        const message = error?.message || 'No se pudo obtener el detalle del traspaso.';
        return throwError(() => new Error(message));
      }),
    );
  }

  finalizarTraspaso(payload: FinalizarTraspasoPayload): Observable<boolean> {
    return this.http.post<FinalizarTraspasoApiResponse>(this.finalizarEndpoint, payload).pipe(
      map((res) => {
        if (!res.success) {
          throw new Error(res.message || 'No se pudo finalizar el traspaso.');
        }
        return true;
      }),
      catchError((error) => {
        console.error('INV_EnviarTraspaso error', error);
        const message = error?.message || 'No se pudo finalizar el traspaso.';
        return throwError(() => new Error(message));
      }),
    );
  }

  obtenerTraspasosPendientes(sucursal: string): Observable<TraspasoPendiente[]> {
    const params = new HttpParams().set('sucursal', sucursal);
    return this.http.get<TraspasosPendientesApiResponse>(this.pendientesEndpoint, { params }).pipe(
      map((res) => res.response?.data ?? []),
      catchError((error) => {
        console.error('INV_GetTraspasosPendientesRecibir error', error);
        const message = error?.message || 'No se pudieron obtener los traspasos pendientes.';
        return throwError(() => new Error(message));
      }),
    );
  }

  actualizarCantidadRecibida(payload: ActualizarCantidadRecibidaPayload): Observable<boolean> {
    return this.http.post<ActualizarCantidadRecibidaApiResponse>(this.actualizarCantidadEndpoint, payload).pipe(
      map((res) => {
        if (!res.success) {
          throw new Error(res.message || 'No se pudo actualizar la cantidad recibida.');
        }
        return true;
      }),
      catchError((error) => {
        console.error('INV_UpdateCantidadRecibidaTraspaso error', error);
        const message = error?.message || 'No se pudo actualizar la cantidad recibida.';
        return throwError(() => new Error(message));
      }),
    );
  }

  recibirTraspaso(payload: RecibirTraspasoPayload): Observable<boolean> {
    return this.http.post<RecibirTraspasoApiResponse>(this.recibirTraspasoEndpoint, payload).pipe(
      map((res) => {
        if (!res.success) {
          throw new Error(res.message || 'No se pudo autorizar el traspaso.');
        }
        return true;
      }),
      catchError((error) => {
        console.error('INV_RecibirTraspaso error', error);
        const message = error?.message || 'No se pudo autorizar el traspaso.';
        return throwError(() => new Error(message));
      }),
    );
  }

  obtenerTraspasosEnTransito(sucursal: string): Observable<TraspasoEnTransito[]> {
    const params = new HttpParams().set('sucursal', sucursal);
    return this.http.get<TraspasosEnTransitoApiResponse>(this.traspasosEnTransitoEndpoint, { params }).pipe(
      map((res) => res.response?.data ?? []),
      catchError((error) => {
        console.error('GetTraspasosEnTransito error', error);
        const message = error?.message || 'No se pudieron obtener los traspasos en tránsito.';
        return throwError(() => new Error(message));
      }),
    );
  }

  obtenerTraspasosEnviados(fechaInicial: string, fechaFinal: string): Observable<TraspasoEnviado[]> {
    const params = new HttpParams()
      .set('fecha_inicial', fechaInicial)
      .set('fecha_final', fechaFinal);
    return this.http.get<TraspasosEnviadosApiResponse>(this.traspasosEnviadosEndpoint, { params }).pipe(
      map((res) => res.response?.data ?? []),
      catchError((error) => {
        console.error('GetTraspasosEnviados error', error);
        const message = error?.message || 'No se pudieron obtener los traspasos enviados.';
        return throwError(() => new Error(message));
      }),
    );
  }

  obtenerTraspasosConDiferencia(fechaInicial: string, fechaFinal: string, sucursal?: string): Observable<TraspasoConDiferencia[]> {
    let params = new HttpParams().set('fecha_inicial', fechaInicial).set('fecha_final', fechaFinal);
    if (sucursal && sucursal.trim()) {
      params = params.set('sucursal', sucursal.trim());
    }

    return this.http.get<TraspasosConDiferenciaApiResponse>(this.traspasosConDiferenciaEndpoint, { params }).pipe(
      map((res) => res.response?.data ?? []),
      catchError((error) => {
        console.error('GetDiferenciasTraspasos error', error);
        const message = error?.message || 'No se pudieron obtener los traspasos con diferencia.';
        return throwError(() => new Error(message));
      }),
    );
  }

  obtenerExistencias(idFamilia: string, idDepartamento: string, fecha: string): Observable<ExistenciaInventario[]> {
    const params = new HttpParams()
      .set('id_familia', idFamilia)
      .set('id_departamento', idDepartamento)
      .set('fecha', fecha);

    return this.http.get<ExistenciasInventarioApiResponse>(this.existenciasEndpoint, { params }).pipe(
      map((res) => res.response?.data ?? []),
      catchError((error) => {
        console.error('INV_GetFechasCierre error', error);
        const message = error?.message || 'No se pudieron obtener las existencias.';
        return throwError(() => new Error(message));
      }),
    );
  }

  obtenerExistenciaHoy(familia?: string, departamento?: string, codigo?: string | null): Observable<ExistenciaHoyItem[]> {
    const familiaParam = (familia || '').trim() || '0';
    const departamentoParam = (departamento || '').trim() || '0';
    const codigoParam = (codigo || '').trim() || 'null';

    const params = new HttpParams()
      .set('familia', familiaParam)
      .set('departamento', departamentoParam)
      .set('codigo', codigoParam);

    return this.http.get<ExistenciaHoyApiResponse>(this.existenciaHoyEndpoint, { params }).pipe(
      map((res) => res.response?.data ?? []),
      catchError((error) => {
        console.error('GetExistenciaHoy error', error);
        const message = error?.message || 'No se pudieron obtener las existencias del día.';
        return throwError(() => new Error(message));
      }),
    );
  }

  obtenerExistenciasNegativas(): Observable<ExistenciaNegativaItem[]> {
    return this.http.get<ExistenciasNegativasApiResponse>(this.existenciasNegativasEndpoint).pipe(
      map((res) => res.response?.data ?? []),
      catchError((error) => {
        console.error('GetExistenciasNegativas error', error);
        const message = error?.message || 'No se pudieron obtener las existencias negativas.';
        return throwError(() => new Error(message));
      }),
    );
  }
}
