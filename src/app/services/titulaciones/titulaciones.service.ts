import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../../config/app.config.env';

@Injectable({ providedIn: 'root' })
export class TitulacionesService {
  private apiUrl = `${APP_CONFIG.apiUrl}/titulaciones`;

  constructor(private http: HttpClient) {}

  obtenerTitulaciones(): Observable<any[]> {
    return this.http.get<any[]>(this.apiUrl);
  }

  crearTitulacion(titulacion: {
    nombre_titulacion: string;
    tipo: string;
    duracion_meses?: number | null;
    fecha_inicio?: string | null;
    fecha_fin?: string | null;
    valor_matricula?: number | null;
    valor_mensualidad?: number | null;
    asignaturas?: any[];
  }): Observable<any> {
    return this.http.post(this.apiUrl, titulacion);
  }

  actualizarTitulacion(id: number, titulacion: {
    nombre_titulacion: string;
    tipo: string;
    duracion_meses?: number | null;
    fecha_inicio?: string | null;
    fecha_fin?: string | null;
    valor_matricula?: number | null;
    valor_mensualidad?: number | null;
  }): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, titulacion);
  }

  eliminarTitulacion(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}
