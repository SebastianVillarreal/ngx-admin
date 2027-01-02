import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { map } from 'rxjs/operators';
import { AuthService } from '../../../auth/auth.service';
import { environment } from '../../../../environments/environment';

export interface Insumo {
  Id: number;
  CodigoArticulo: string;
  Descripcion: string;
  CostoEmpaque: number;
  FactorEmpaque: number;
  UnidadMedida: string;
  CostoUnitario: number;
  Activo: boolean;
  FechaRegistro: string;
}

export interface NuevoInsumo {
  codigoArticulo: string;
  UnidadMedida: number;
  FactorEmpaque: number;
}

interface Respuesta<T> {
  StatusCode?: number;
  success: boolean;
  message?: string;
  response?: { data: T };
}

function verificar<T>(res: Respuesta<T>): Respuesta<T> {
  if (!res?.success || res.StatusCode >= 400 || res.response?.data === false) {
    throw new Error(res?.message || 'El servicio de insumos no pudo completar la operación.');
  }
  return res;
}

@Injectable({ providedIn: 'root' })
export class InsumosService {
  private readonly api = environment.apiBase;

  constructor(private http: HttpClient, private auth: AuthService) {}

  listar(): Observable<Insumo[]> {
    return this.http.get<Respuesta<Insumo[]>>(this.api + '/RES_Insumos_Get').pipe(
      map(res => {
        const items = verificar(res).response?.data;
        if (!Array.isArray(items)) throw new Error('No se recibió la lista de insumos.');
        return items;
      }),
    );
  }

  guardar(insumo: NuevoInsumo): Observable<string> {
    const usuario = this.auth.getUser()?.Id;
    if (!usuario) return throwError(new Error('No se encontró el usuario de la sesión.'));
    return this.http.post<Respuesta<unknown>>(this.api + '/RES_Insumos_Insert', { ...insumo, usuario }).pipe(
      map(res => verificar(res).message || 'Insumo guardado.'),
    );
  }

  eliminar(id: number): Observable<string> {
    return this.http.post<Respuesta<unknown>>(this.api + '/RES_DeleteInsumo', { pId: String(id) }).pipe(
      map(res => verificar(res).message || 'Insumo eliminado.'),
    );
  }
}
