import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { throwError } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../auth/auth.service';
import { CambioCosteo, filaCosteo, RenglonCosteo } from './costeo';

interface Respuesta<T> {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: { data: T };
}

export interface ListaCosteo {
  proveedor: number;
  folio: number;
}

function datos<T>(res: Respuesta<T>): T {
  if (!res?.success || res.StatusCode >= 400 || res.response?.data == null) {
    throw new Error(res?.message || 'Respuesta inválida del servicio de costeo.');
  }
  return res.response.data;
}

@Injectable({ providedIn: 'root' })
export class CosteoService {
  private readonly api = environment.apiBase;

  constructor(private http: HttpClient, private auth: AuthService) {}

  consultar({ proveedor, folio }: ListaCosteo) {
    return this.http.get<Respuesta<RenglonCosteo[]>>(this.api + '/GetRenglonesListaCosteo', {
      params: { proveedor, folio },
    }).pipe(map(res => datos(res).map(filaCosteo)));
  }

  guardar(cambio: CambioCosteo) {
    return this.http.post<Respuesta<boolean>>(this.api + '/UpdateRenglonListaCosteo', cambio).pipe(
      map(res => {
        if (datos(res) !== true) throw new Error('El servicio rechazó la actualización.');
      }),
    );
  }

  programar({ proveedor, folio }: ListaCosteo, fecha: string) {
    const usuario = this.auth.getUser()?.Id;
    if (!usuario) return throwError(new Error('No se encontró el usuario de la sesión.'));
    return this.http.post<Respuesta<string>>(this.api + '/ProgramarPrecio', {
      FechaAplicacion: fecha, Usuario: usuario, IdProveedor: proveedor, FolioLista: folio,
    }).pipe(map(res => datos(res)));
  }
}
