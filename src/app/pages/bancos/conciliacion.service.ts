import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { environment } from '../../../environments/environment';

export interface FichaBanco {
  Concepto: number;
  IdFicha: number;
  TipoFicha: string | null;
  Importe: number;
  FechaVenta: string | null;
  FechaActualizacion: string | null;
  IdMovimientoBanco: number;
  FechaMovimiento: string | null;
  Descripcion: string | null;
  EstatusConciliacion: string | null;
  DiasDiferencia: number;
}

interface ConciliacionResponse {
  success: boolean;
  message?: string;
  response?: { data?: FichaBanco[] };
}

@Injectable({ providedIn: 'root' })
export class ConciliacionService {
  constructor(private readonly http: HttpClient) {}

  consultar(fechaInicial: string, fechaFinal: string): Observable<FichaBanco[]> {
    return this.http.get<ConciliacionResponse>(`${environment.apiBase}/CTB_ConciliacionFichasVsBancos`, {
      params: { fechaInicial, fechaFinal },
    }).pipe(map(payload => {
      if (!payload?.success) {
        throw new Error(payload?.message || 'No se pudo consultar la conciliación.');
      }

      return payload.response?.data ?? [];
    }));
  }
}
