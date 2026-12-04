import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { environment } from '../../../environments/environment';

export interface MovimientoBanco {
  Id: number;
  Cuenta: string;
  Importe: number;
  Descripcion: string;
  Referencia: string;
  Cargo: string;
  Concepto: string;
  ClabeBeneficiario: string;
  FechaMovimiento: string;
  FechaRegistro: string;
  Usuario: number;
}

export interface NuevoMovimientoBanco {
  Cuenta: string;
  Importe: string;
  Descripcion: string;
  Referencia: string;
  Cargo: string;
  Concepto: string;
  ClabeBeneficiario: string;
  FechaMovimiento: string;
  Usuario: string;
}

export interface SpeiConciliacion {
  Sucursal: string;
  IdSpei: number;
  IdMovimientoBanco: number;
  FechaPago: string;
  NumeroSpei: string;
  FolioStr: string;
  ReferenciaSpei: string;
  TotalPagado: number;
  FechaMovimiento: string;
  ReferenciaBanco: string;
  ImporteBanco: number;
  DescripcionBanco: string;
  CuentaBanco: string;
  CargoAbono: string;
  Diferencia: number;
  ReferenciaCoincide: number;
  ImporteCoincide: number;
  EstatusConciliacion: string;
}

export interface BancoSinErp {
  IdMovimientoBanco: number;
  FechaMovimiento: string;
  ReferenciaBanco: string;
  ImporteBanco: number;
  Descripcion: string;
  Cuenta: string;
  CargoAbono: string;
  Estatus: string;
}

interface ConciliacionSpei {
  Conciliacion?: SpeiConciliacion[];
  SpeiBancoNoExisteEnErp?: BancoSinErp[];
}

interface RespuestaBancos<T> {
  success: boolean;
  message?: string;
  response?: { data?: T };
}

@Injectable({ providedIn: 'root' })
export class BancosService {
  constructor(private readonly http: HttpClient) {}

  consultarSpei(fechaInicial: string, fechaFinal: string): Observable<ConciliacionSpei> {
    return this.http.get<RespuestaBancos<ConciliacionSpei>>(
      environment.apiBase + '/CTB_ConciliacionSpeis', { params: { fechaInicial, fechaFinal } },
    ).pipe(map(payload => {
      if (!payload?.success) {
        throw new Error(payload?.message || 'No se pudo consultar la conciliación SPEI.');
      }
      return payload.response?.data ?? {};
    }));
  }

  consultarMovimientos(): Observable<MovimientoBanco[]> {
    return this.http.get<RespuestaBancos<MovimientoBanco[]>>(
      environment.apiBase + '/CTB_MovimientosBanco_GetAll',
    ).pipe(map(payload => {
      if (!payload?.success) {
        throw new Error(payload?.message || 'No se pudieron consultar los movimientos.');
      }
      return payload.response?.data ?? [];
    }));
  }

  insertarMovimiento(movimiento: NuevoMovimientoBanco): Observable<{ success: boolean; message?: string }> {
    return this.http.post<RespuestaBancos<{ Id: number }>>(
      environment.apiBase + '/CTB_MovimientosBanco_Insert', movimiento,
    );
  }
}
