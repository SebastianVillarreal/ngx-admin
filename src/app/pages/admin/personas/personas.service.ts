import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { throwError } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../auth/auth.service';

export interface PersonaForm {
  Nombre: string;
  ApPaterno: string;
  ApMaterno: string;
  NombreUsuario: string;
  Perfil: number;
  Porcentaje: number;
}

export interface Persona extends PersonaForm {
  IdUsuario: number;
  NombreSede: string;
  PerfilDescripcion: string;
  Activo: number;
}

interface Respuesta<T> {
  StatusCode?: number;
  success: boolean;
  message?: string;
  response?: { data: T };
}

function datos<T>(res: Respuesta<T>): T {
  if (!res || res.success === false || res.StatusCode >= 400 || res.response?.data == null ||
      res.response.data === false) {
    throw new Error(res?.message || 'Respuesta inválida del servidor.');
  }
  return res.response.data;
}

function lista<T>(res: Respuesta<T[]>): T[] {
  const rows = datos(res);
  if (!Array.isArray(rows)) throw new Error('Listado inválido.');
  return rows;
}

@Injectable({ providedIn: 'root' })
export class PersonasService {
  private readonly api = environment.apiBase;

  constructor(private http: HttpClient, private auth: AuthService) {}

  personas() {
    return this.http.post<Respuesta<Persona[]>>(this.api + '/GetUsuarios', {}).pipe(map(res => lista(res)));
  }

  perfiles() {
    return this.http.post<Respuesta<{ Id: number; Nombre: string }[]>>(this.api + '/GetPerfiles', {})
      .pipe(map(res => lista(res)));
  }

  detalle(id: number) {
    return this.http.get<Respuesta<Persona[]>>(this.api + '/GetUsuarioById', { params: { id } }).pipe(
      map(res => {
        const persona = lista(res).find(p => +p.IdUsuario === +id);
        if (!persona) throw new Error('No se encontró la persona.');
        return persona;
      }),
    );
  }

  guardar(id: number, form: PersonaForm) {
    if (id) {
      return this.http.post<Respuesta<string>>(this.api + '/ActualizarDescuentoUsuario', {
        id, descuento: form.Porcentaje, Nombre: form.Nombre, ApellidoPaterno: form.ApPaterno,
        ApellidoMaterno: form.ApMaterno, Perfil: form.Perfil, NombreUsuario: form.NombreUsuario,
      }).pipe(map(res => datos(res)));
    }
    const IdSede = this.auth.getUser()?.IdSucursal;
    if (!IdSede) return throwError(new Error('La sesión no tiene sucursal.'));
    return this.http.post<Respuesta<string>>(this.api + '/InsertPersona', {
      ...form, IdUsuario: 0, IdSede,
    }).pipe(map(res => datos(res)));
  }

  estado(IdUsuario: number, Estatus: number) {
    return this.http.post<Respuesta<string>>(this.api + '/DesactivarUsuario', { IdUsuario, Estatus })
      .pipe(map(res => datos(res)));
  }
}
