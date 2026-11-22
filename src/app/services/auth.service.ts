import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../config/app.config.env';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = APP_CONFIG.apiUrl;

  constructor(private http: HttpClient) {}

  // 🔐 Login
  login(email: string, contrasena: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/login`, { email, contrasena: contrasena });
  }

  // 📧 Paso 1: Solicitar código de recuperación al correo
  solicitarCodigoRecuperacion(email: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/recuperar/solicitar`, { email });
  }

  // 🔢 Paso 2: Verificar código de recuperación recibido en el correo
  verificarCodigoRecuperacion(email: string, codigo: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/recuperar/verificar`, { email, codigo });
  }

  // 🔑 Paso 3: Restablecer contraseña con el código verificado
  restablecerContrasena(email: string, codigo: string, nueva_contrasena: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/recuperar/restablecer`, {
      email,
      codigo,
      nueva_contrasena
    });
  }

  // 🧾 Registro
  register(userData: any): Observable<any> {
    const payload = {
      usuario_id: userData.usuario_id, // puedes dejarlo así o manejarlo en backend
      nombre_completo: userData.nombre_completo,
      email: userData.email,
      contrasena: userData.contrasena,
      rol_id: this.mapRole(userData.rol_id),
      activo: true
    };
    return this.http.post(`${this.apiUrl}/auth/register`, payload);
  }

  // 🧩 Mapea el nombre del rol a un ID numérico (ajusta según tu BD)
  private mapRole(role: string): number {
    switch (role) {
      case 'Administrador': return 1;
      case 'Docente': return 2;
      case 'Estudiante': return 3;
      default: return 0;
    }
  }

  getRoleFromToken(): number | null {
    const token = localStorage.getItem('token');
    if (!token) return null;

    try {
        const payload = token.split('.')[1];
        const decoded = JSON.parse(atob(payload));
        return decoded.rol || null; // Devuelve el ID numérico del rol
    } catch (e) {
        return null;
    }
}
}
