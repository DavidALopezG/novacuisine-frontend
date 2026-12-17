import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../../config/app.config.env';

export interface PortalConfiguracion {
  config_id?: number;
  aviso_activo: boolean;
  aviso_etiqueta: string;
  aviso_texto: string;
  aviso_cta_texto: string;
  aviso_cta_url: string;
  hero_eyebrow: string;
  hero_titulo: string;
  hero_titulo_destacado: string;
  hero_subtitulo: string;
  hero_imagen_url: string;
  ind1_titulo: string;
  ind1_subtitulo: string;
  ind2_titulo: string;
  ind2_subtitulo: string;
  ind3_titulo: string;
  ind3_subtitulo: string;
  instituto_cita: string;
  instituto_descripcion: string;
  instituto_imagen_url: string;
  direccion: string;
  ciudad: string;
  telefono: string;
  whatsapp_numero: string;
  correo_publico: string;
  horario_lunes_viernes: string;
  horario_sabados: string;
  facebook_url: string;
  instagram_url: string;
  instagram_handle: string;
  actualizado_en?: string;
  actualizado_por?: string;
}

export interface PortalNoticia {
  noticia_id?: number;
  titulo: string;
  categoria: string;
  resumen: string;
  contenido: string;
  imagen_url: string;
  destacada: boolean;
  publicada: boolean;
  fecha_publicacion: string;
  fecha_expiracion?: string | null;
  orden: number;
  creado_en?: string;
  actualizado_en?: string;
  actualizado_por?: string;
}

export interface PortalTitulacion {
  titulacion_id: number;
  nombre_titulacion: string;
  tipo: string;
  duracion_meses: number;
}

export interface PortalPublicoResponse {
  configuracion: PortalConfiguracion | null;
  noticias: PortalNoticia[];
  titulaciones: PortalTitulacion[];
}

export interface PortalAdminResponse {
  configuracion: PortalConfiguracion | null;
  noticias: PortalNoticia[];
  categorias: string[];
}

export const PORTAL_CONFIG_DEFAULT: PortalConfiguracion = {
  aviso_activo: true,
  aviso_etiqueta: 'NOVA 2026',
  aviso_texto: 'Inscripciones abiertas en Ciencias Gastronómicas & IPAR · Variedad de horarios y facilidades de pago.',
  aviso_cta_texto: 'Consultar por WhatsApp',
  aviso_cta_url: 'https://api.whatsapp.com/send?phone=593986012599&text=Hola%20Nova%20Cuisine%2C%20deseo%20informaci%C3%B3n%20sobre%20inscripciones',
  hero_eyebrow: 'Columna Regni Sapientia · Riobamba, Ecuador',
  hero_titulo: 'Pasión con propósito,',
  hero_titulo_destacado: 'identidad con técnica.',
  hero_subtitulo: 'Ciencia, tecnología, sabores y saberes esperan por ti. En Nova Cuisine — Escuela de Dirección Gastronómica e IPAR formamos profesionales capaces de liderar cocinas, pastelerías y emprendimientos culinarios.',
  hero_imagen_url: 'assets/imagenes/portal/hero-gastronomia.jpg',
  ind1_titulo: 'Presencial & Online',
  ind1_subtitulo: 'Modalidades flexibles y talleres prácticos',
  ind2_titulo: 'Máx. 6 por Estación',
  ind2_subtitulo: 'Formación personalizada con chefs instructores',
  ind3_titulo: '3 Niveles Progresivos',
  ind3_subtitulo: 'Iniciación, Profesionalización y Especialización',
  instituto_cita: 'Columna Regni Sapientia — El saber al servicio del arte culinario.',
  instituto_descripcion: 'Más allá de las cocinas y talleres, el sistema web de Nova Cuisine centraliza la vida académica, técnica y financiera del instituto en una sola plataforma segura.',
  instituto_imagen_url: 'assets/imagenes/portal/pasteleria-barismo.jpg',
  direccion: '5 de Junio & Esmeraldas, Riobamba, Ecuador',
  ciudad: 'Riobamba, Chimborazo · Ecuador',
  telefono: '098 601 2599',
  whatsapp_numero: '593986012599',
  correo_publico: 'novacuisine2021@outlook.com',
  horario_lunes_viernes: 'Lunes a Viernes: 08:30 – 18:00',
  horario_sabados: 'Sábados: 09:00 – 13:00',
  facebook_url: 'https://www.facebook.com/novacuisine.edg',
  instagram_url: 'https://www.instagram.com/novacuisine_rio',
  instagram_handle: '@novacuisine_rio'
};

export const PORTAL_NOTICIAS_DEFAULT: PortalNoticia[] = [
  {
    noticia_id: 1,
    titulo: 'Imposición de Bandas: Candidatas a Srta. Nova Cuisine 2027',
    categoria: 'Eventos',
    resumen: 'Una noche inolvidable de emoción, elegancia y talento estudiantil dio inicio al camino hacia la corona en la categoría Diversidad Gastronómica.',
    contenido: 'La emoción, la elegancia y los sueños se hicieron protagonistas durante la esperada ceremonia de Imposición de Bandas de nuestras candidatas a Srta. Nova Cuisine 2027. Bajo la categoría "Diversidad Gastronómica", representantes de Iniciación, Ciencias Gastronómicas e IPAR iniciaron el camino hacia la corona en una noche llena de orgullo institucional en Riobamba.',
    imagen_url: 'assets/imagenes/portal/academia-taller.jpg',
    destacada: true,
    publicada: true,
    fecha_publicacion: '2026-12-15',
    orden: 1
  },
  {
    noticia_id: 2,
    titulo: 'Oferta Académica NOVA 2026: Estudia Ciencias Gastronómicas y Gestión',
    categoria: 'Admisiones',
    resumen: 'Inscripciones abiertas con variedad de horarios y facilidades de pago para nuevos aspirantes en Riobamba y modalidad online.',
    contenido: '¡Tu futuro culinario comienza hoy! Abrimos inscripciones para nuestra Oferta Académica NOVA 2026 en Gastronomía y Artes Culinarias, con modalidad presencial y online, variedad de horarios y facilidades de pago diseñadas para impulsar tu carrera profesional.',
    imagen_url: 'assets/imagenes/portal/hero-gastronomia.jpg',
    destacada: false,
    publicada: true,
    fecha_publicacion: '2026-12-14',
    orden: 2
  },
  {
    noticia_id: 3,
    titulo: 'Formación Especializada IPAR: Chef Panadero y Pastelero Profesional',
    categoria: 'IPAR',
    resumen: 'Domina panadería artesanal, chocolatería, pastelería moderna y técnicas de vanguardia con práctica intensiva en taller.',
    contenido: 'A través de IPAR, nuestra línea especializada en panadería y pastelería profesional, aprenderás desde masas madre y bollería laminada hasta pastelería de vitrina, chocolatería y montajes de vanguardia con práctica guiada en talleres equipados en Riobamba.',
    imagen_url: 'assets/imagenes/portal/pasteleria-barismo.jpg',
    destacada: false,
    publicada: true,
    fecha_publicacion: '2026-12-12',
    orden: 3
  },
  {
    noticia_id: 4,
    titulo: 'Acceso habilitado al Sistema Web Académico, Recetario y Estado de Cuenta',
    categoria: 'Comunicados',
    resumen: 'Estudiantes y docentes matriculados pueden ingresar con sus credenciales institucionales para consultar horarios, recetas técnicas y pagos.',
    contenido: 'Recordamos a todos los estudiantes y docentes que el portal web NovaCuisine está activo las 24 horas para consultar horarios, descargar recetas técnicas autorizadas y revisar estados de cuenta. Si olvidaste tu contraseña, puedes recuperarla en 3 pasos desde la pantalla de inicio de sesión.',
    imagen_url: 'assets/imagenes/portal/academia-taller.jpg',
    destacada: false,
    publicada: true,
    fecha_publicacion: '2026-12-10',
    orden: 4
  }
];

export const PORTAL_TITULACIONES_DEFAULT: PortalTitulacion[] = [
  { titulacion_id: 1, nombre_titulacion: 'Gastronomía y Artes Culinarias', tipo: 'Titulación', duracion_meses: 12 },
  { titulacion_id: 2, nombre_titulacion: 'Pastelería y Panadería Profesional', tipo: 'Titulación', duracion_meses: 6 },
  { titulacion_id: 3, nombre_titulacion: 'Gestión de Alimentos y Bebidas (Sommelier y Barista)', tipo: 'Titulación', duracion_meses: 12 },
  { titulacion_id: 4, nombre_titulacion: 'Barismo', tipo: 'Certificación', duracion_meses: 15 }
];

@Injectable({ providedIn: 'root' })
export class PortalService {
  private apiUrl = `${APP_CONFIG.apiUrl}/portal`;

  constructor(private http: HttpClient) {}

  obtenerPortalPublico(): Observable<PortalPublicoResponse> {
    return this.http.get<PortalPublicoResponse>(`${this.apiUrl}/publico`);
  }

  obtenerPortalAdmin(): Observable<PortalAdminResponse> {
    return this.http.get<PortalAdminResponse>(`${this.apiUrl}/admin`);
  }

  actualizarConfiguracion(payload: PortalConfiguracion): Observable<{ mensaje: string; configuracion: PortalConfiguracion }> {
    return this.http.put<{ mensaje: string; configuracion: PortalConfiguracion }>(`${this.apiUrl}/configuracion`, payload);
  }

  subirImagen(archivo: File): Observable<{ mensaje: string; imagen_url: string }> {
    const formData = new FormData();
    formData.append('imagen', archivo);
    return this.http.post<{ mensaje: string; imagen_url: string }>(`${this.apiUrl}/imagen`, formData);
  }

  crearNoticia(payload: Partial<PortalNoticia>): Observable<{ mensaje: string; noticia: PortalNoticia }> {
    return this.http.post<{ mensaje: string; noticia: PortalNoticia }>(`${this.apiUrl}/noticias`, payload);
  }

  actualizarNoticia(id: number, payload: Partial<PortalNoticia>): Observable<{ mensaje: string; noticia: PortalNoticia }> {
    return this.http.put<{ mensaje: string; noticia: PortalNoticia }>(`${this.apiUrl}/noticias/${id}`, payload);
  }

  cambiarEstadoNoticia(id: number, payload: { publicada?: boolean; destacada?: boolean }): Observable<{ mensaje: string; noticia: PortalNoticia }> {
    return this.http.patch<{ mensaje: string; noticia: PortalNoticia }>(`${this.apiUrl}/noticias/${id}/estado`, payload);
  }

  eliminarNoticia(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/noticias/${id}`);
  }

  resolverImagenUrl(url?: string | null, fallback = 'assets/imagenes/portal/academia-taller.jpg'): string {
    const limpia = (url || '').trim();
    if (!limpia) return fallback;
    if (/^https?:\/\//i.test(limpia)) return limpia;
    if (limpia.startsWith('/uploads/')) return `${APP_CONFIG.backendUrl}${limpia}`;
    if (limpia.startsWith('/assets/')) return limpia.slice(1);
    return limpia;
  }
}
