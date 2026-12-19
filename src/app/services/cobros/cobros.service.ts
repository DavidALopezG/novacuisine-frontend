import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../../config/app.config.env';

@Injectable({
  providedIn: 'root'
})
export class CobrosService {
  private apiUrl = `${APP_CONFIG.apiUrl}/cobros`;

  constructor(private http: HttpClient) { }

  private paramsPeriodo(periodo?: string): { params?: HttpParams } {
    if (!periodo || !periodo.trim()) return {};
    return { params: new HttpParams().set('periodo', periodo.trim()) };
  }

  // NECESARIO: Definición correcta del método GET
  obtenerObligaciones(periodo?: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/obligaciones`, this.paramsPeriodo(periodo));
  }

  
  crearObligacion(obligacion: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/obligaciones`, obligacion);
  }

  registrarPago(pagoData: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/pagar`, pagoData);
  }

  // Importación masiva de obligaciones desde un archivo Excel
  importarObligacionesExcel(archivo: File, periodoAcademico?: string): Observable<any> {
    const formData = new FormData();
    formData.append('archivo', archivo);
    if (periodoAcademico && periodoAcademico.trim()) {
      formData.append('periodo_academico', periodoAcademico.trim());
    }
    return this.http.post(`${this.apiUrl}/obligaciones/importar-excel`, formData);
  }

  // Estado de cuenta real del estudiante autenticado
  obtenerMisObligaciones(periodo?: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/mis-obligaciones`, this.paramsPeriodo(periodo));
  }

  // Estudiante sube el comprobante de su pago (transferencia/Deuna)
  subirComprobante(obligacionId: number, archivo: File, montoDeclarado: number): Observable<any> {
    const formData = new FormData();
    formData.append('comprobante', archivo);
    formData.append('monto_declarado', String(montoDeclarado));
    return this.http.post(`${this.apiUrl}/obligaciones/${obligacionId}/comprobante`, formData);
  }

  // Descarga autenticada (JWT) del comprobante de pago como Blob
  obtenerArchivoComprobante(obligacionId: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/obligaciones/${obligacionId}/comprobante`, {
      responseType: 'blob'
    });
  }

  // Admin aprueba el comprobante (aplica el pago)
  aprobarComprobante(obligacionId: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/obligaciones/${obligacionId}/comprobante/aprobar`, {});
  }

  // Admin rechaza el comprobante
  rechazarComprobante(obligacionId: number, observacion?: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/obligaciones/${obligacionId}/comprobante/rechazar`, { observacion });
  }

  // ── Planes de pago, estado de cuenta, recargos y correo (Administrador) ──
  crearPlan(plan: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/planes`, plan);
  }

  eliminarPlan(planId: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/planes/${planId}`);
  }

  obtenerEstadoCuentaAdmin(estudianteId: string | number): Observable<any> {
    return this.http.get(`${this.apiUrl}/estudiantes/${estudianteId}/estado-cuenta`);
  }

  pagarAcumulado(estudianteId: string | number, data: { monto: number; metodo_pago: string; plan_id?: number | null }): Observable<any> {
    return this.http.put(`${this.apiUrl}/estudiantes/${estudianteId}/pagar`, data);
  }

  editarCuota(obligacionId: number, data: { monto_base?: number; fecha_vencimiento?: string; concepto?: string }): Observable<any> {
    return this.http.put(`${this.apiUrl}/cuotas/${obligacionId}`, data);
  }

  condonarRecargo(obligacionId: number, motivo: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/cuotas/${obligacionId}/condonar-recargo`, { motivo });
  }

  obtenerConfiguracion(): Observable<any> {
    return this.http.get(`${this.apiUrl}/configuracion`);
  }

  guardarConfiguracion(cfg: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/configuracion`, cfg);
  }

  aplicarRecargosAhora(): Observable<any> {
    return this.http.post(`${this.apiUrl}/recargos/aplicar`, {});
  }

  enviarRecordatorio(estudianteId: string | number, forzar = false): Observable<any> {
    return this.http.post(`${this.apiUrl}/notificaciones/recordatorio`, { estudiante_id: estudianteId, forzar });
  }

  enviarRecordatorioMasivo(forzar = false): Observable<any> {
    return this.http.post(`${this.apiUrl}/notificaciones/recordatorio-masivo`, { forzar });
  }

  obtenerResumen(periodo?: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/resumen`, this.paramsPeriodo(periodo));
  }
}