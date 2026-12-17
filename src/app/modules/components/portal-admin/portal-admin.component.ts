import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ConfirmationService } from 'primeng/api';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TooltipModule } from 'primeng/tooltip';
import { TextareaModule } from 'primeng/textarea';

import {
  PORTAL_CONFIG_DEFAULT,
  PortalConfiguracion,
  PortalNoticia,
  PortalService
} from '../../../services/portal/portal.service';
import { NotificacionService } from '../../../services/notificacion/notificacion.service';
import { SpinnerComponent } from '../../../shared/spinner/spinner.component';

@Component({
  selector: 'app-portal-admin',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    SpinnerComponent,
    TableModule,
    TagModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    InputNumberModule,
    SelectModule,
    ToggleSwitchModule,
    ConfirmDialogModule,
    TooltipModule,
    TextareaModule
  ],
  providers: [ConfirmationService],
  templateUrl: './portal-admin.component.html'
})
export class PortalAdminComponent implements OnInit {
  loading = true;
  vistaActiva: 'noticias' | 'portada' = 'noticias';

  config: PortalConfiguracion = { ...PORTAL_CONFIG_DEFAULT };
  noticias: PortalNoticia[] = [];
  filtroTexto = '';

  categoriasOptions = [
    { label: 'Eventos', value: 'Eventos' },
    { label: 'Admisiones', value: 'Admisiones' },
    { label: 'IPAR (Pastelería / Panadería)', value: 'IPAR' },
    { label: 'Comunicados', value: 'Comunicados' },
    { label: 'Noticias', value: 'Noticias' }
  ];

  imagenesPreset = [
    { label: 'Taller y Academia', url: 'assets/imagenes/portal/academia-taller.jpg' },
    { label: 'Alta Cocina (Hero)', url: 'assets/imagenes/portal/hero-gastronomia.jpg' },
    { label: 'Pastelería y Barismo', url: 'assets/imagenes/portal/pasteleria-barismo.jpg' }
  ];

  // Modal noticia
  mostrarModalNoticia = false;
  editandoNoticiaId: number | null = null;
  guardandoNoticia = false;
  subiendoImagenNoticia = false;
  formNoticia: PortalNoticia = this.crearFormNoticiaVacio();

  // Guardado configuración
  guardandoConfig = false;
  subiendoImagenHero = false;
  subiendoImagenInstituto = false;

  constructor(
    private portalService: PortalService,
    private notif: NotificacionService,
    private confirmacion: ConfirmationService
  ) {}

  ngOnInit(): void {
    this.cargarDatos();
  }

  private hoyISO(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  private crearFormNoticiaVacio(): PortalNoticia {
    return {
      titulo: '',
      categoria: 'Eventos',
      resumen: '',
      contenido: '',
      imagen_url: 'assets/imagenes/portal/academia-taller.jpg',
      destacada: false,
      publicada: true,
      fecha_publicacion: this.hoyISO(),
      fecha_expiracion: '',
      orden: 1
    };
  }

  cargarDatos(): void {
    this.loading = true;
    this.portalService.obtenerPortalAdmin().subscribe({
      next: (res) => {
        if (res?.configuracion) {
          this.config = { ...PORTAL_CONFIG_DEFAULT, ...res.configuracion };
        }
        this.noticias = Array.isArray(res?.noticias) ? res.noticias : [];
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.notif.error(err?.error?.error || 'No se pudo cargar la configuración del portal web.');
      }
    });
  }

  get noticiasFiltradas(): PortalNoticia[] {
    const q = this.filtroTexto.trim().toLowerCase();
    if (!q) return this.noticias;
    return this.noticias.filter(
      (n) =>
        n.titulo.toLowerCase().includes(q) ||
        n.categoria.toLowerCase().includes(q) ||
        n.resumen.toLowerCase().includes(q)
    );
  }

  get totalPublicadasActivas(): number {
    return this.noticias.filter((n) => n.publicada && !this.estaExpirada(n)).length;
  }

  get noticiaDestacadaActual(): PortalNoticia | undefined {
    return this.noticias.find((n) => n.destacada && n.publicada && !this.estaExpirada(n));
  }

  estaExpirada(noticia: PortalNoticia): boolean {
    if (!noticia.fecha_expiracion) return false;
    return String(noticia.fecha_expiracion).slice(0, 10) < this.hoyISO();
  }

  resolverImg(url?: string | null, fallback = 'assets/imagenes/portal/academia-taller.jpg'): string {
    return this.portalService.resolverImagenUrl(url, fallback);
  }

  abrirPaginaPublica(): void {
    window.open('/', '_blank', 'noopener');
  }

  // ===================== CRUD NOTICIAS =====================

  abrirModalNuevaNoticia(): void {
    this.editandoNoticiaId = null;
    this.formNoticia = this.crearFormNoticiaVacio();
    this.formNoticia.orden = this.noticias.length + 1;
    this.mostrarModalNoticia = true;
  }

  abrirModalEditarNoticia(noticia: PortalNoticia): void {
    this.editandoNoticiaId = noticia.noticia_id || null;
    this.formNoticia = {
      ...noticia,
      fecha_publicacion: noticia.fecha_publicacion ? String(noticia.fecha_publicacion).slice(0, 10) : this.hoyISO(),
      fecha_expiracion: noticia.fecha_expiracion ? String(noticia.fecha_expiracion).slice(0, 10) : ''
    };
    this.mostrarModalNoticia = true;
  }

  guardarNoticia(): void {
    if (!this.formNoticia.titulo.trim() || this.formNoticia.titulo.trim().length < 4) {
      this.notif.advertencia('Ingresa un título de al menos 4 caracteres.');
      return;
    }
    if (!this.formNoticia.resumen.trim() || this.formNoticia.resumen.trim().length < 10) {
      this.notif.advertencia('Ingresa un resumen breve de al menos 10 caracteres.');
      return;
    }
    if (!this.formNoticia.contenido.trim() || this.formNoticia.contenido.trim().length < 10) {
      this.notif.advertencia('Ingresa el contenido completo de la noticia.');
      return;
    }

    const payload: Partial<PortalNoticia> = {
      titulo: this.formNoticia.titulo.trim(),
      categoria: this.formNoticia.categoria,
      resumen: this.formNoticia.resumen.trim(),
      contenido: this.formNoticia.contenido.trim(),
      imagen_url: this.formNoticia.imagen_url?.trim() || 'assets/imagenes/portal/academia-taller.jpg',
      destacada: Boolean(this.formNoticia.destacada),
      publicada: Boolean(this.formNoticia.publicada),
      fecha_publicacion: this.formNoticia.fecha_publicacion || this.hoyISO(),
      fecha_expiracion: this.formNoticia.fecha_expiracion?.trim() || null,
      orden: Number(this.formNoticia.orden) || 1
    };

    this.guardandoNoticia = true;
    const req$ = this.editandoNoticiaId
      ? this.portalService.actualizarNoticia(this.editandoNoticiaId, payload)
      : this.portalService.crearNoticia(payload);

    req$.subscribe({
      next: (res) => {
        this.guardandoNoticia = false;
        this.mostrarModalNoticia = false;
        this.notif.exito(res.mensaje || 'Noticia guardada correctamente.');
        this.cargarDatos();
      },
      error: (err) => {
        this.guardandoNoticia = false;
        this.notif.error(err?.error?.error || 'No se pudo guardar la noticia.');
      }
    });
  }

  togglePublicada(noticia: PortalNoticia): void {
    if (!noticia.noticia_id) return;
    const nuevoEstado = !noticia.publicada;
    this.portalService.cambiarEstadoNoticia(noticia.noticia_id, { publicada: nuevoEstado }).subscribe({
      next: () => {
        noticia.publicada = nuevoEstado;
        this.notif.exito(nuevoEstado ? 'Noticia visible en la página pública.' : 'Noticia ocultada (borrador).');
      },
      error: (err) => {
        this.notif.error(err?.error?.error || 'No se pudo cambiar el estado.');
      }
    });
  }

  marcarDestacada(noticia: PortalNoticia): void {
    if (!noticia.noticia_id) return;
    const nuevoValor = !noticia.destacada;
    this.portalService.cambiarEstadoNoticia(noticia.noticia_id, { destacada: nuevoValor }).subscribe({
      next: () => {
        this.notif.exito(nuevoValor ? 'Noticia fijada como destacada en portada.' : 'Noticia removida de destacada.');
        this.cargarDatos();
      },
      error: (err) => {
        this.notif.error(err?.error?.error || 'No se pudo actualizar el destaque.');
      }
    });
  }

  confirmarEliminarNoticia(noticia: PortalNoticia): void {
    if (!noticia.noticia_id) return;
    this.confirmacion.confirm({
      header: 'Eliminar Noticia',
      message: `¿Seguro que deseas eliminar permanentemente "${noticia.titulo}" de la página web?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.portalService.eliminarNoticia(noticia.noticia_id!).subscribe({
          next: () => {
            this.notif.exito('Noticia eliminada correctamente.');
            this.cargarDatos();
          },
          error: (err) => {
            this.notif.error(err?.error?.error || 'No se pudo eliminar la noticia.');
          }
        });
      }
    });
  }

  // ===================== SUBIDA DE IMÁGENES =====================

  onSubirImagen(event: Event, destino: 'noticia' | 'hero' | 'instituto'): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      this.notif.advertencia('La imagen supera el límite máximo de 5 MB.');
      input.value = '';
      return;
    }

    if (destino === 'noticia') this.subiendoImagenNoticia = true;
    if (destino === 'hero') this.subiendoImagenHero = true;
    if (destino === 'instituto') this.subiendoImagenInstituto = true;

    this.portalService.subirImagen(file).subscribe({
      next: (res) => {
        if (destino === 'noticia') {
          this.formNoticia.imagen_url = res.imagen_url;
          this.subiendoImagenNoticia = false;
        } else if (destino === 'hero') {
          this.config.hero_imagen_url = res.imagen_url;
          this.subiendoImagenHero = false;
        } else {
          this.config.instituto_imagen_url = res.imagen_url;
          this.subiendoImagenInstituto = false;
        }
        input.value = '';
        this.notif.exito('Imagen subida. Recuerda guardar los cambios.');
      },
      error: (err) => {
        this.subiendoImagenNoticia = false;
        this.subiendoImagenHero = false;
        this.subiendoImagenInstituto = false;
        input.value = '';
        this.notif.error(err?.error?.error || 'Error al subir la imagen.');
      }
    });
  }

  // ===================== GUARDAR CONFIGURACIÓN PORTADA =====================

  guardarConfiguracion(): void {
    if (!this.config.hero_titulo?.trim() || this.config.hero_titulo.trim().length < 3) {
      this.notif.advertencia('El título principal de portada es obligatorio.');
      return;
    }
    this.guardandoConfig = true;
    this.portalService.actualizarConfiguracion(this.config).subscribe({
      next: (res) => {
        this.guardandoConfig = false;
        if (res?.configuracion) {
          this.config = { ...this.config, ...res.configuracion };
        }
        this.notif.exito(res.mensaje || 'Portal web actualizado correctamente.');
      },
      error: (err) => {
        this.guardandoConfig = false;
        this.notif.error(err?.error?.error || 'No se pudo guardar la configuración.');
      }
    });
  }

  severidadCategoria(cat: string): 'warn' | 'info' | 'success' | 'secondary' | 'contrast' {
    switch (cat) {
      case 'Eventos': return 'warn';
      case 'Admisiones': return 'success';
      case 'IPAR': return 'contrast';
      case 'Comunicados': return 'info';
      default: return 'secondary';
    }
  }
}
