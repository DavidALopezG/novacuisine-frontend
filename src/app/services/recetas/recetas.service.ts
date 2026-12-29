import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../../config/app.config.env';

@Injectable({ providedIn: 'root' })
export class RecetasService {
  private apiUrl = `${APP_CONFIG.apiUrl}/recetas`;

  constructor(private http: HttpClient) {}

  private paramsPeriodo(periodo?: string): { params?: HttpParams } {
    if (!periodo || !periodo.trim()) return {};
    return { params: new HttpParams().set('periodo', periodo.trim()) };
  }

  // Recetario maestro (Docente/Admin)
  obtenerRecetas(periodo?: string): Observable<any[]> {
    return this.http.get<any[]>(this.apiUrl, this.paramsPeriodo(periodo));
  }

  obtenerRecetaPorId(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }

  crearReceta(receta: any): Observable<any> {
    return this.http.post(this.apiUrl, receta);
  }

  actualizarReceta(id: number, receta: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, receta);
  }

  eliminarReceta(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }

  // Versionado
  crearVersion(id: number, version: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/${id}/versiones`, version);
  }

  aprobarVersion(versionId: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/versiones/${versionId}/aprobar`, {});
  }

  // Asignación a estudiantes
  asignarReceta(id: number, estudianteId: string, periodoAcademico?: string): Observable<any> {
    const body: any = { estudiante_id: estudianteId };
    if (periodoAcademico && periodoAcademico.trim()) {
      body.periodo_academico = periodoAcademico.trim();
    }
    return this.http.post(`${this.apiUrl}/${id}/asignar`, body);
  }

  // Vista Estudiante
  misRecetas(periodo?: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/mis-recetas`, this.paramsPeriodo(periodo));
  }

  // Ficha técnica en PDF, generada 100% en el backend (mismo patrón que Reportes)
  exportarPdf(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/exportar/pdf`, { responseType: 'blob' });
  }

  // Foto del resultado final del plato / bebida
  subirImagen(id: number, archivo: File): Observable<any> {
    const formData = new FormData();
    formData.append('imagen', archivo);
    return this.http.post(`${this.apiUrl}/${id}/imagen`, formData);
  }

  eliminarImagen(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}/imagen`);
  }
}
