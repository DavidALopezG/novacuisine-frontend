import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../../config/app.config.env';

@Injectable({ providedIn: 'root' })
export class ParametrosService {
  private apiUrl = `${APP_CONFIG.apiUrl}/parametros`;

  constructor(private http: HttpClient) {}

  obtenerCatalogo(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/catalogo`);
  }

  listarParametrosAdmin(): Observable<any> {
    return this.http.get<any>(this.apiUrl);
  }

  crearParametro(payload: {
    categoria: string;
    valor: string;
    descripcion?: string;
    orden?: number;
    activo?: boolean;
  }): Observable<any> {
    return this.http.post(this.apiUrl, payload);
  }

  actualizarParametro(id: number, payload: {
    valor?: string;
    descripcion?: string;
    orden?: number;
    activo?: boolean;
  }): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, payload);
  }

  eliminarParametro(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }

  guardarConfigSmtp(payload: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/smtp/configurar`, payload);
  }

  probarEnvioCorreo(email: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/smtp/probar`, { email });
  }
}
