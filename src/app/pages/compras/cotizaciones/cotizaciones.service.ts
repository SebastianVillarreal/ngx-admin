import { environment } from '../../../../environments/environment';
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

export interface ProveedorDto {
  Id: number;
  nombre: string;
}

interface ProveedoresApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: ProveedorDto[];
  };
}

export interface InsertCotizacionPayload {
  IdSucursal: string;
  IdProveedor: string;
  IdUsuario: string;
}

interface InsertCotizacionApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: number;
  };
}

export interface DetalleCotizacionItem {
  Id: number;
  IdCotizacion: number;
  Codigo: string;
  Descripcion: string;
  Cantidad: number;
  CantidadSinCargo: number;
  CantidadTotal: number;
  Costo: number;
  CostoConDescuento: number;
  Total: number;
  PorcentajeDescuento: string;
}

export interface TotalesCotizacion {
  Subtotal: number;
  Iva: number;
  Ieps: number;
  Descuento: number;
  Total: number;
}

interface TotalesCotizacionApiResponse {
  success: boolean;
  message?: string;
  response?: { data?: TotalesCotizacion[] };
}

export const ESTATUS_COTIZACION_CREADA = 1;

export interface DescuentoRenglonCotizacion {
  Id: number;
  Consecutivo: number;
  PorcentajeDescuento: number;
  Costo: number;
  Fecha: string;
}

interface RespuestaRenglones<T> {
  success: boolean;
  message?: string;
  response?: { data?: T };
}

export interface InsertDetalleCotizacionPayload {
  IdCotizacion: string;
  Codigo: string;
  Cantidad: string;
  Costo: string;
}

interface DetalleCotizacionApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: DetalleCotizacionItem[];
  };
}

interface FinalizarCotizacionPayload {
  IdCotizacion: string;
  Estatus: string;
  Usuario: string;
}

interface FinalizarCotizacionApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: boolean;
  };
}

export interface CotizacionResumen {
  Id: number;
  IdSucursal: number;
  IdProveedor: number;
  IdUsuario: number;
  Proveedor: string;
  Comprador: string;
  Fecha: string;
  FechaEstimada: string;
  NombreEstatus: string;
  DiasRetraso: number;
  Estatus: number;
}

export interface CotizacionSinFinalizarItem {
  Id: number;
  IdSucursal: number;
  IdProveedor: number;
  IdUsuario: number;
  Proveedor: string;
  Comprador: string;
  Fecha: string;
}

interface CotizacionesApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: CotizacionResumen[];
  };
}

interface CotizacionesSinFinalizarApiResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: CotizacionSinFinalizarItem[];
  };
}

@Injectable({ providedIn: 'root' })
export class CotizacionesService {
  private readonly proveedoresEndpoint = `${environment.apiBase}/GetProveedores`;
  private readonly detalleEndpoint = `${environment.apiBase}/GetDetalleCotizacion`;
  private readonly finalizarEndpoint = `${environment.apiBase}/FinalizarCotizacion`;
  private readonly cotizacionesEndpoint = `${environment.apiBase}/GetCotizaciones`;
  private readonly cotizacionesSinFinalizarEndpoint = `${environment.apiBase}/GetCotizacionesSF`;
  private readonly pedidoSugeridoEndpoint = `${environment.apiBase}/HerramientaCompras_Nuevo`;

  constructor(private readonly http: HttpClient) {}

  obtenerProveedores(): Observable<ProveedorDto[]> {
    return this.http.post<ProveedoresApiResponse>(this.proveedoresEndpoint, {}).pipe(
      map((res) => res.response?.data ?? []),
      catchError((error) => {
        console.error('GetProveedores error', error);
        return throwError(() => new Error('No se pudieron cargar los proveedores.'));
      }),
    );
  }

  insertarCotizacion(payload: InsertCotizacionPayload): Observable<number> {
    return this.http.post<InsertCotizacionApiResponse>(`${environment.apiBase}/InsertCotizacion`, payload).pipe(
      map((res) => res.response?.data ?? 0),
      catchError((error) => {
        console.error('InsertCotizacion error', error);
        return throwError(() => new Error('No se pudo guardar la cotización.'));
      }),
    );
  }

  insertarDetalleCotizacion(payload: InsertDetalleCotizacionPayload): Observable<boolean> {
    return this.mutarRenglon('InsertarDetalleCotizacion', payload, 'registro insertado').pipe(map(() => true));
  }

  obtenerDetalleCotizacion(idCotizacion: string): Observable<DetalleCotizacionItem[]> {
    return this.http.post<DetalleCotizacionApiResponse>(this.detalleEndpoint, { IdCotizacion: idCotizacion }).pipe(
      map((res) => res.response?.data ?? []),
      catchError((error) => {
        console.error('GetDetalleCotizacion error', error);
        return throwError(() => new Error('No se pudo obtener el detalle de la cotización.'));
      }),
    );
  }

  obtenerEstatusCotizacion(Id: number): Observable<number> {
    return this.http.post<RespuestaRenglones<Array<{ Id: number; Estatus: number }>>>(
      `${environment.apiBase}/GetCotizacionById`, { Id },
    ).pipe(map((respuesta) => {
      const datos = respuesta?.response?.data;
      const cotizacion = Array.isArray(datos) ? datos.find(item => item.Id === Id) : undefined;
      if (!respuesta?.success || !cotizacion || !Number.isInteger(cotizacion.Estatus)) {
        throw new Error('No se pudo confirmar el estado de la cotización.');
      }
      return cotizacion.Estatus;
    }));
  }

  actualizarCantidad(IdRenglon: number, Cantidad: number): Observable<void> {
    return this.mutarRenglon('UpdateCantidadCotizacion', { IdRenglon, Cantidad }, true);
  }

  actualizarCantidadSinCargo(IdRenglon: number, Cantidad: number): Observable<void> {
    return this.mutarRenglon('InsertMercanciaSinCargoCot', { IdRenglon, Cantidad }, true);
  }

  eliminarRenglon(Id: number): Observable<void> {
    return this.mutarRenglon('EliminarRenglonCotizacion', { Id }, 1);
  }

  obtenerDescuentos(idRenglon: number): Observable<DescuentoRenglonCotizacion[]> {
    return this.http.get<RespuestaRenglones<DescuentoRenglonCotizacion[]>>(
      `${environment.apiBase}/GetDescuentosRenglonCotizacion`,
      { params: new HttpParams().set('id_renglon', String(idRenglon)) },
    ).pipe(map((respuesta) => {
      const descuentos = respuesta?.response?.data;
      if (!respuesta?.success || !Array.isArray(descuentos)) {
        throw new Error(respuesta?.message || 'No se pudieron cargar los descuentos del renglón.');
      }
      return descuentos;
    }));
  }

  agregarDescuento(IdRenglon: number, Descuento: number): Observable<void> {
    return this.mutarRenglon('InsertarDescuentoRenglonCotizacion', { IdRenglon, Descuento }, true);
  }

  eliminarDescuento(IdDescuento: number): Observable<void> {
    return this.mutarRenglon('EliminarDescuentoRenglon', { IdDescuento }, 1);
  }

  private mutarRenglon(endpoint: string, payload: object, esperado: true | 1 | 'registro insertado'): Observable<void> {
    return this.http.post<RespuestaRenglones<string | boolean | number>>(
      `${environment.apiBase}/${endpoint}`, payload,
    ).pipe(map((respuesta) => {
      const resultado = String(respuesta?.response?.data ?? '').trim().toLowerCase();
      if (!respuesta?.success || resultado !== String(esperado)) {
        throw new Error('La API no confirmó el cambio en los renglones de la cotización.');
      }
    }));
  }

  obtenerTotalesCotizacion(idCotizacion: number): Observable<TotalesCotizacion> {
    return this.http.post<TotalesCotizacionApiResponse>(`${environment.apiBase}/GetTotalesCotizacion`, null, {
      params: new HttpParams().set('idCotizacion', String(idCotizacion)),
    }).pipe(
      map((respuesta) => {
        const totales = respuesta?.response?.data?.[0];
        if (!respuesta?.success || !totales) {
          throw new Error(respuesta?.success
            ? 'No hay importes disponibles para esta cotización.'
            : respuesta?.message || 'No se pudieron cargar los totales de la cotización.');
        }
        return totales;
      }),
    );
  }

  obtenerCotizaciones(proveedorId: string): Observable<CotizacionResumen[]> {
    const params = new HttpParams().set('proveedor', proveedorId);
    return this.http.get<CotizacionesApiResponse>(this.cotizacionesEndpoint, { params }).pipe(
      map((res) => res.response?.data ?? []),
      catchError((error) => {
        console.error('GetCotizaciones error', error);
        return throwError(() => new Error('No se pudieron obtener las cotizaciones.'));
      }),
    );
  }

  obtenerCotizacionesSinFinalizar(): Observable<CotizacionSinFinalizarItem[]> {
    return this.http.get<CotizacionesSinFinalizarApiResponse>(this.cotizacionesSinFinalizarEndpoint).pipe(
      map((res) => res.response?.data ?? []),
      catchError((error) => {
        console.error('GetCotizacionesSF error', error);
        return throwError(() => new Error('No se pudieron obtener las cotizaciones sin finalizar.'));
      }),
    );
  }

  finalizarCotizacion(payload: FinalizarCotizacionPayload): Observable<boolean> {
    return this.http.post<FinalizarCotizacionApiResponse>(this.finalizarEndpoint, payload).pipe(
      map((res) => Boolean(res.response?.data)),
      catchError((error) => {
        console.error('FinalizarCotizacion error', error);
        return throwError(() => new Error('No se pudo finalizar la cotización.'));
      }),
    );
  }

  descargarPedidoSugerido(
    fechaInicial: string,
    fechaFinal: string,
    fechaExistencia: string,
  ): Observable<HttpResponse<Blob>> {
    const params = new HttpParams()
      .set('fecha_inicial', fechaInicial)
      .set('fecha_final', fechaFinal)
      .set('fecha_existencia', fechaExistencia);

    return this.http.get(this.pedidoSugeridoEndpoint, {
      params,
      observe: 'response',
      responseType: 'blob',
    }).pipe(
      catchError((error) => {
        console.error('HerramientaCompras_Nuevo error', error);
        return throwError(() => new Error('No se pudo descargar el pedido sugerido.'));
      }),
    );
  }
}
