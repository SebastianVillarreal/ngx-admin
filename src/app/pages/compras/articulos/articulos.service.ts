import { environment } from '../../../../environments/environment';
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { EMPTY, Observable, of } from 'rxjs';
import { catchError, expand, map, reduce } from 'rxjs/operators';

export interface ArticuloDto {
  Codigo: string;
  Descripcion: string;
  UMedida: string | null;
  ImpuestoUno: number | null;
  ImpuestoDos: number | null;
  ImpuestoTres: number | null;
  IvaSn: number;
  IepsSn: number;
  PrecioFinalImpuestos: number;
  PrecioOriginalImpuestos: number;
  PrecioOriginal: number;
  PrecioOferta: number;
  PrecioFinal: number;
  Iva: number;
  Ieps: number;
  Familia: string;
  NombreFamilia: string;
  UltimoPrecio: number;
  Existencia: number;
  Ventas: number;
  Dias: number;
  Cedis: number;
  Faltante: number;
  NombreDepartamento: string;
  Departamento: string;
  CostoEstandar: number;
  TipoProducto: number;
  nTipoProducto: string | null;
  FechaUltimoPrecio: string;
  FolioUltimaEntrada: string;
  TipoUltimaEntrada: string;
  ClaveSat: string;
  FechaUltimaEntrada: string | null;
  FormulaSN: number;
  Proveedor: string | null;
  IdRegistro: number;
  Costo: number;
  PrecioMayoreo: number;
  PrecioMayoreoCred: number;
  PrecioPv: number;
  CantidadCaja: number;
  CantidadTotal: number;
  CostoActual: number;
  Margen: number;
  PorcentajeAlcohol: number;
  Unidad: number;
  IepsEspecial: number;
  Inventariable: number;
  IdUsuario: number;
  Estatus: number;
  SoloPiso?: number;
}

export interface ApiResponse<T> {
  StatusCode: number;
  success: boolean;
  message: string;
  response: {
    data: T[];
  };
}

interface RespuestaArticulo<T> {
  StatusCode: number;
  success: boolean;
  message: string;
  response?: { data?: T };
}

export interface ActualizarArticuloPayload {
  Codigo: string;
  IdUsuario: number;
  Descripcion: string;
  Familia: string;
  UMedida: string;
  ClaveSat: string;
  PrecioFinalImpuestos: number;
  Costo: number;
  PrecioMayoreo: number;
  PrecioMayoreoCred: number;
  ImpuestoUno: string;
  ImpuestoDos: string;
  ImpuestoTres: string;
  Inventariable: number;
  MermaAutorizada: number;
}

export type ArticuloDetalle = Omit<ActualizarArticuloPayload, 'Codigo' | 'IdUsuario' | 'PrecioFinalImpuestos'> & {
  Departamento: string;
  PrecioOriginal: number;
};

export interface GetArticulosParams {
  skip: number;
  pageSize: number;
  search: string;
}

export interface DepartamentoDto {
  Id: number;
  Nombre: string;
}

export interface FamiliaDto {
  Id: number;
  Nombre: string;
  IdDepartamento: number;
  NombreDepartamento: string;
}

export interface ActivarArticuloPayload {
  Codigo: string;
  Estatus: string;
  Inventariable: string;
  Usuario: string;
}

export interface InsertFolioCambioPrecioPayload {
  IdSucursal: string;
  IdUsuario: string;
}

export interface InsertCambioPrecioPayload {
  Codigo: string;
  Costo: string;
  PrecioFinal: string;
  PrecioMayoreo: string;
  PrecioMayoreoCred: string;
  IdUsuario: string;
}

export interface CambioPrecioItem {
  Codigo: string;
  Descripcion: string;
  PrecioFinal: number;
  Costo: number;
  PrecioMayoreo: number;
  PrecioMayoreoCred: number;
}

@Injectable({ providedIn: 'root' })
export class ArticulosService {
  private readonly url = `${environment.apiBase}/GetArticulos`;
  private readonly createUrl = `${environment.apiBase}/InsertArticulo`;
  private readonly activarArticuloUrl = `${environment.apiBase}/ActivarArticulo`;
  private readonly insertFolioCambioPrecioUrl = `${environment.apiBase}/InsertFolioCambioPrecio`;
  private readonly insertCambioPrecioUrl = `${environment.apiBase}/InsertCambioPrecio`;
  private readonly getCambiosPrecioUrl = `${environment.apiBase}/GetCambiosPrecio`;
  private readonly ejecutarCambioPreciosUrl = `${environment.apiBase}/EjecutarCambioPrecios`;

  constructor(private http: HttpClient) {}

  getArticulos(params: GetArticulosParams): Observable<{ rows: ArticuloDto[]; total: number }> {
    return this.getPaginaArticulos(params).pipe(
      catchError((error) => {
        console.error('Error cargando artículos', error);
        return of({ rows: [], total: 0 });
      }),
    );
  }

  getPaginaArticulos(params: GetArticulosParams): Observable<{ rows: ArticuloDto[]; total: number }> {
    const body = {
      skip: String(params.skip ?? 0),
      pageSize: String(params.pageSize ?? 10),
      search: params.search ?? '',
    };
    return this.http.post<RespuestaArticulo<ArticuloDto[]>>(this.url, body).pipe(
      map((res) => {
        const rows = this.obtenerDatos(res, 'No se pudieron cargar los artículos.');
        if (!Array.isArray(rows)) {
          throw new Error('El catálogo de artículos devolvió una respuesta inválida.');
        }
        return { rows, total: rows[0]?.CantidadTotal ?? rows.length };
      }),
    );
  }

  getTodosArticulos(search: string): Observable<ArticuloDto[]> {
    const pageSize = 500;
    return this.getPaginaArticulos({ skip: 0, pageSize, search }).pipe(
      map(({ rows, total }) => ({ rows, total, skip: 0 })),
      expand(({ skip, total }) => {
        const siguiente = skip + pageSize;
        return siguiente >= total ? EMPTY : this.getPaginaArticulos({ skip: siguiente, pageSize, search }).pipe(
          map(({ rows }) => ({ rows, total, skip: siguiente })),
        );
      }, 1),
      reduce((items, { rows }) => {
        rows.forEach((row) => items.set(row.Codigo.trim(), row));
        return items;
      }, new Map<string, ArticuloDto>()),
      map((items) => [...items.values()]),
    );
  }

  getArticuloParaEditar(codigo: string): Observable<ArticuloDetalle> {
    return this.http.post<RespuestaArticulo<ArticuloDetalle>>(`${environment.apiBase}/GetArticulo`, {
      Articulo: codigo,
      Clave: 'N/A',
    }).pipe(
      map((res) => {
        const detalle = this.obtenerDatos(res, 'No se pudo cargar el artículo.');
        if (!detalle.Descripcion?.trim() || detalle.Inventariable == null || detalle.MermaAutorizada == null) {
          throw new Error('La API no devolvió la ficha completa del artículo.');
        }
        return detalle;
      }),
    );
  }

  updateArticulo(payload: ActualizarArticuloPayload): Observable<void> {
    return this.http.post<RespuestaArticulo<string>>(`${environment.apiBase}/UpdateArticulo`, payload).pipe(
      map((res) => {
        const resultado = this.obtenerDatos(res, 'No se pudo guardar el artículo.');
        if (resultado.trim() !== 'Registro insertado') {
          throw new Error('La API no confirmó la actualización del artículo.');
        }
      }),
    );
  }

  // Crea un artículo. Retorna true si el backend responde 2xx.
  createArticulo(body: any): Observable<boolean> {
    return this.http.post<ApiResponse<any>>(this.createUrl, body).pipe(
      map((res) => !!res && res.success === true),
      catchError((err) => {
        console.error('Error creando artículo', err);
        return of(false);
      })
    );
  }

  getDepartamentos(): Observable<DepartamentoDto[]> {
    return this.http.post<RespuestaArticulo<DepartamentoDto[]>>(`${environment.apiBase}/GetDepartamentos`, null).pipe(
      map((res) => this.obtenerDatos(res, 'No se pudieron cargar los departamentos.')),
    );
  }

  getFamilias(idDepartamento: number): Observable<FamiliaDto[]> {
    return this.http.post<RespuestaArticulo<FamiliaDto[]>>(`${environment.apiBase}/GetFamilias`, {
      IdDepartamento: String(idDepartamento),
    }).pipe(
      map((res) => this.obtenerDatos(res, 'No se pudieron cargar las familias.')),
    );
  }

  private obtenerDatos<T>(res: RespuestaArticulo<T>, mensaje: string): T {
    const data = res?.response?.data;
    if (!res?.success || res.StatusCode !== 200 || data == null) {
      throw new Error(res?.message || mensaje);
    }
    return data;
  }

  activarArticulo(payload: ActivarArticuloPayload): Observable<boolean> {
    return this.http.post<RespuestaArticulo<number>>(this.activarArticuloUrl, payload).pipe(
      map((res) => res?.success === true && res.response?.data === 1),
      catchError((err) => {
        console.error('Error activando articulo', err);
        return of(false);
      }),
    );
  }

  insertFolioCambioPrecio(payload: InsertFolioCambioPrecioPayload): Observable<boolean> {
    return this.http.post<ApiResponse<any>>(this.insertFolioCambioPrecioUrl, payload).pipe(
      map((res) => !!res && (res.success === true || res.StatusCode === 200)),
      catchError((err) => {
        console.error('Error creando folio de cambio de precio', err);
        return of(false);
      }),
    );
  }

  insertCambioPrecio(payload: InsertCambioPrecioPayload): Observable<boolean> {
    return this.http.post<ApiResponse<any>>(this.insertCambioPrecioUrl, payload).pipe(
      map((res) => !!res && (res.success === true || res.StatusCode === 200)),
      catchError((err) => {
        console.error('Error insertando renglon de cambio de precio', err);
        return of(false);
      }),
    );
  }

  getCambiosPrecio(): Observable<CambioPrecioItem[]> {
    return this.http.post<ApiResponse<CambioPrecioItem>>(this.getCambiosPrecioUrl, {}).pipe(
      map((res) => (res && res.response && (res.response as any).data) || []),
      catchError((err) => {
        console.error('Error obteniendo cambios de precio', err);
        return of([]);
      }),
    );
  }

  ejecutarCambioPrecios(): Observable<boolean> {
    return this.http.post<ApiResponse<any>>(this.ejecutarCambioPreciosUrl, {}).pipe(
      map((res) => !!res && (res.success === true || res.StatusCode === 200)),
      catchError((err) => {
        console.error('Error ejecutando cambio de precios', err);
        return of(false);
      }),
    );
  }
}
