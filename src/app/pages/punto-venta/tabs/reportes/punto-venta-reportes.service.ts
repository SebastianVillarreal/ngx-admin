import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../../environments/environment';

export interface Sucursal {
  Id: number;
  Nombre: string;
}

interface SucursalesResponse {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: {
    data?: Sucursal[];
  };
}

@Injectable({ providedIn: 'root' })
export class PuntoVentaReportesService {
  constructor(private readonly http: HttpClient) {}

  getSucursales(): Observable<Sucursal[]> {
    return this.http.post<SucursalesResponse>(`${environment.apiBase}/GetSucursales`, null).pipe(
      map((result) => {
        const sucursales = result?.response?.data;
        if (result?.StatusCode !== 200 || !result.success || !Array.isArray(sucursales)) {
          throw new Error(result?.message || 'No se pudieron cargar las sucursales.');
        }
        return sucursales;
      }),
    );
  }
}
