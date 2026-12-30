import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { environment } from '../../../../environments/environment';


export interface EntradaCompra {
  IdOrden: number;
  Proveedor: string;
  NumeroNota: string;
  Estatus: string;
  Porcentaje: number;
  PorcentajeCantidad: number;
  Factura: string;
  Fecha: string;
}

export interface DetalleEntradaCompra {
  OrdenCompra: number;
  Codigo: string;
  Descripcion: string;
  UnidadMedida: string;
  CantidadEsperada: number;
  CantidadSurtida: number;
  Diferencia: number;
  DiferenciaStr: string;
}

export interface FiltroEntradas {
  inicio: string;
  fin: string;
  tipo: 0 | 1;
}

export interface FacturaProveedor {
  Id: number;
  IdProveedor: number;
  NombreProveedor: string;
  Factura: string;
  Total: number;
  Fecha: string;
  FechaVencimiento: string;
  Estatus: string;
  ReferenciaPago?: string | null;
}

export interface FiltroFacturas {
  inicio: string;
  fin: string;
  proveedor: number;
}

interface Respuesta<T> {
  success: boolean;
  message?: string;
  response?: { data?: T };
}

function obtenerDatos<T>(respuesta: Respuesta<T>, error: string): T {
  const datos = respuesta?.response?.data;
  if (!respuesta?.success || datos == null) {
    throw new Error(respuesta?.message || error);
  }
  return datos;
}

@Injectable({ providedIn: 'root' })
export class OrdenesCompraService {
  constructor(private readonly http: HttpClient) {}

  obtenerFacturas(filtro: FiltroFacturas): Observable<FacturaProveedor[]> {
    return this.http.get<Respuesta<FacturaProveedor[]>>(environment.apiBase + '/GetFacturasProveedor', {
      params: { fecha_inicial: filtro.inicio, fecha_final: filtro.fin, proveedor: filtro.proveedor },
    }).pipe(
      map(respuesta => obtenerDatos(respuesta, 'No se pudieron cargar las facturas.')),
    );
  }

  importar(archivo: File): Observable<number> {
    const datos = new FormData();
    datos.append('file', archivo, archivo.name);

    return this.http.post<Respuesta<number>>(`${environment.apiBase}/COM_InsertOrdenesCompraImportadas`, datos).pipe(
      map(respuesta => {
        const cantidad = obtenerDatos(respuesta, 'No se pudo importar el archivo.');
        if (!Number.isInteger(cantidad) || cantidad <= 0) {
          throw new Error('La API no confirmó la importación de ningún renglón.');
        }
        return cantidad;
      }),
    );
  }

  entradas(filtro: FiltroEntradas): Observable<EntradaCompra[]> {
    return this.http.get<Respuesta<EntradaCompra[]>>(`${environment.apiBase}/GetComprasEntcoc`, {
      params: { fecha_inicial: filtro.inicio, fecha_final: filtro.fin, proveedor: 0, tipo: filtro.tipo },
    }).pipe(
      map(respuesta => obtenerDatos(respuesta, 'No se pudo cargar el monitoreo de entradas.')),
    );
  }

  detalle(cotizacion: number): Observable<DetalleEntradaCompra[]> {
    return this.http.get<Respuesta<DetalleEntradaCompra[]>>(`${environment.apiBase}/GetDetalleCompra`, {
      params: { cotizacion },
    }).pipe(
      map(respuesta => obtenerDatos(respuesta, 'No se pudo cargar el detalle de la entrada.')),
    );
  }
}
