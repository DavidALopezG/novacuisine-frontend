import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import {
  PORTAL_CONFIG_DEFAULT,
  PORTAL_NOTICIAS_DEFAULT,
  PORTAL_TITULACIONES_DEFAULT,
  PortalConfiguracion,
  PortalNoticia,
  PortalService,
  PortalTitulacion
} from '../../services/portal/portal.service';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.css'
})
export class LandingComponent implements OnInit, OnDestroy {
  config: PortalConfiguracion = { ...PORTAL_CONFIG_DEFAULT };
  noticias: PortalNoticia[] = [...PORTAL_NOTICIAS_DEFAULT];
  titulaciones: PortalTitulacion[] = [...PORTAL_TITULACIONES_DEFAULT];

  categoriaActiva = 'Todas';
  avisoCerrado = false;
  menuMovilAbierto = false;
  noticiaSeleccionada: PortalNoticia | null = null;
  tieneSesionActiva = false;
  anioActual = new Date().getFullYear();

  constructor(
    private portalService: PortalService,
    private router: Router
  ) {}

  ngOnInit(): void {
    document.documentElement.classList.add('nova-landing-active');
    this.verificarSesionActiva();
    this.cargarPortal();
  }

  ngOnDestroy(): void {
    document.documentElement.classList.remove('nova-landing-active');
    document.body.style.overflow = '';
  }

  private verificarSesionActiva(): void {
    const token = localStorage.getItem('token');
    if (!token) {
      this.tieneSesionActiva = false;
      return;
    }
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const expirado = payload.exp && payload.exp * 1000 < Date.now();
      this.tieneSesionActiva = !expirado;
    } catch {
      this.tieneSesionActiva = false;
    }
  }

  private cargarPortal(): void {
    this.portalService.obtenerPortalPublico().subscribe({
      next: (res) => {
        if (res?.configuracion) {
          this.config = { ...PORTAL_CONFIG_DEFAULT, ...res.configuracion };
        }
        if (Array.isArray(res?.noticias)) {
          this.noticias = res.noticias;
        }
        if (Array.isArray(res?.titulaciones) && res.titulaciones.length > 0) {
          this.titulaciones = res.titulaciones;
        }
      },
      error: () => {
        // Mantiene los valores institucionales por defecto para no romper la vista pública
      }
    });
  }

  get categoriasDisponibles(): string[] {
    const base = new Set<string>(['Todas']);
    for (const n of this.noticias) {
      if (n.categoria) base.add(n.categoria);
    }
    return Array.from(base);
  }

  get noticiasFiltradas(): PortalNoticia[] {
    if (this.categoriaActiva === 'Todas') return this.noticias;
    return this.noticias.filter((n) => n.categoria === this.categoriaActiva);
  }

  get noticiaDestacada(): PortalNoticia | null {
    const lista = this.noticiasFiltradas;
    if (lista.length === 0) return null;
    return lista.find((n) => n.destacada) || lista[0];
  }

  get noticiasSecundarias(): PortalNoticia[] {
    const dest = this.noticiaDestacada;
    if (!dest) return [];
    return this.noticiasFiltradas.filter((n) => n !== dest);
  }

  get whatsappHref(): string {
    const num = (this.config.whatsapp_numero || '593986012599').replace(/[^\d]/g, '');
    return `https://api.whatsapp.com/send?phone=${num}&text=${encodeURIComponent(
      'Hola Nova Cuisine, deseo información sobre su oferta académica e inscripciones.'
    )}`;
  }

  get avisoHref(): string {
    return this.config.aviso_cta_url?.trim() || this.whatsappHref;
  }

  resolverImg(url?: string | null, fallback = 'assets/imagenes/portal/academia-taller.jpg'): string {
    return this.portalService.resolverImagenUrl(url, fallback);
  }

  irAlSistema(): void {
    this.menuMovilAbierto = false;
    if (this.tieneSesionActiva) {
      this.router.navigate(['/dashboard/inicio']);
    } else {
      this.router.navigate(['/login']);
    }
  }

  scrollA(seccionId: string): void {
    this.menuMovilAbierto = false;
    const el = document.getElementById(seccionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  seleccionarCategoria(cat: string): void {
    this.categoriaActiva = cat;
  }

  abrirNoticia(noticia: PortalNoticia): void {
    this.noticiaSeleccionada = noticia;
    document.body.style.overflow = 'hidden';
  }

  cerrarNoticia(): void {
    this.noticiaSeleccionada = null;
    document.body.style.overflow = '';
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.noticiaSeleccionada) {
      this.cerrarNoticia();
    }
  }

  esProgramaIpar(nombre: string): boolean {
    const t = (nombre || '').toLowerCase();
    return t.includes('pastel') || t.includes('panad') || t.includes('ipar');
  }

  descripcionPrograma(tit: PortalTitulacion): string {
    const t = (tit.nombre_titulacion || '').toLowerCase();
    if (t.includes('gastronom')) {
      return 'Ciencias Gastronómicas & Gestión: cocina nacional e internacional, técnicas de alta cocina, costos, recetario técnico y dirección de brigadas.';
    }
    if (t.includes('pastel') || t.includes('panad') || t.includes('ipar')) {
      return 'Formación integral como Chef Panadero y Pastelero: masas laminadas, panificación artesanal, repostería fina y chocolatería creativa.';
    }
    if (t.includes('alimentos') || t.includes('sommelier')) {
      return 'Especialización en Sommelier, Barista, maridaje, servicio de sala y administración moderna de restaurantes y cafeterías de especialidad.';
    }
    if (t.includes('baris')) {
      return 'Extracción de espresso, calibración de molino, arte latte, métodos filtrados y diseño de carta de bebidas de autor.';
    }
    return `Programa de ${tit.tipo || 'formación profesional'} con enfoque práctico en talleres equipados y acompañamiento de chefs instructores.`;
  }

  formatearDuracion(tit: PortalTitulacion): string {
    if (!tit.duracion_meses) return tit.tipo || 'Formación';
    return tit.duracion_meses === 1 ? '1 mes' : `${tit.duracion_meses} meses`;
  }

  formatearFecha(fecha?: string | null): string {
    if (!fecha) return 'Actualidad';
    const limpia = String(fecha).slice(0, 10);
    const partes = limpia.split('-');
    if (partes.length !== 3) return limpia;
    const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    const m = Math.max(0, Math.min(11, parseInt(partes[1], 10) - 1));
    return `${parseInt(partes[2], 10)} ${meses[m]} ${partes[0]}`;
  }
}
