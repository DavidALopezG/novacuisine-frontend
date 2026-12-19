import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../../config/app.config.env';

@Injectable({ providedIn: 'root' })
export class EstudiantesService {
  private url = `${APP_CONFIG.apiUrl}/estudiantes`;

  constructor(private http: HttpClient) {}

  getEstudiantes(): Observable<any[]> {
    return this.http.get<any[]>(this.url);
  }

  // Perfil real del estudiante autenticado (Mi Perfil)
  getMiPerfil(): Observable<any> {
    return this.http.get<any>(`${this.url}/perfil/me`);
  }

  // Obtener recetas y saldos de un estudiante específico
  getPerfilCompleto(id: string | number): Observable<any> {
    return this.http.get<any>(`${this.url}/${id}/detalle`);
  }

  // Asignar receta al estudiante (usa el endpoint real de /api/recetas/:id/asignar)
  asignarReceta(estudianteId: string | number, recetaId: number): Observable<any> {
    return this.http.post(`${APP_CONFIG.apiUrl}/recetas/${recetaId}/asignar`, {
      estudiante_id: estudianteId
    });
  }

  createEstudiante(data: any): Observable<any> {
    return this.http.post(this.url, data);
  }

  actualizarEstudiante(id: string | number, data: any): Observable<any> {
    return this.http.put(`${this.url}/${id}`, data);
  }

  eliminarEstudiante(id: string | number): Observable<any> {
    return this.http.delete(`${this.url}/${id}`);
  }

  cambiarEstado(id: string | number, activo: boolean): Observable<any> {
    return this.http.put(`${this.url}/${id}/estado`, { activo });
  }

  // Foto tipo carnet (requisito de inscripción institucional)
  subirFoto(id: string | number, archivo: File): Observable<any> {
    const formData = new FormData();
    formData.append('foto', archivo);
    return this.http.post(`${this.url}/${id}/foto`, formData);
  }
}