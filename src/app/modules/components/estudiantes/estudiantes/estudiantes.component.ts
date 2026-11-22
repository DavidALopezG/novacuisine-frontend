import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EstudiantesService } from './../../../../services/estudiantes/estudiantes.service';
import { RecetasService } from './../../../../services/recetas/recetas.service';
import { TitulacionesService } from './../../../../services/titulaciones/titulaciones.service';
import { NotificacionService } from '../../../../services/notificacion/notificacion.service';
import { SpinnerComponent } from '../../../../shared/spinner/spinner.component';
import { APP_CONFIG } from '../../../../config/app.config.env';

import { ConfirmationService } from 'primeng/api';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { ToolbarModule } from 'primeng/toolbar';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { MessageModule } from 'primeng/message';
import { TooltipModule } from 'primeng/tooltip';
import { DividerModule } from 'primeng/divider';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

@Component({
  selector: 'app-estudiantes',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    SpinnerComponent,
    TableModule,
    TagModule,
    ButtonModule,
    DialogModule,
    ToolbarModule,
    IconFieldModule,
    InputIconModule,
    InputTextModule,
    SelectModule,
    MessageModule,
    TooltipModule,
    DividerModule,
    ConfirmDialogModule,
  ],
  providers: [ConfirmationService],
  templateUrl: './estudiantes.component.html',
  styleUrl: './estudiantes.component.css'
})
export class EstudiantesComponent implements OnInit {
  // Datos
  listaEstudiantes: any[] = [];
  recetasDelEstudiante: any[] = [];
  estudianteSeleccionado: any = null;
  titulaciones: any[] = []; // catálogo para el select del modal de registro
  catalogoRecetas: any[] = []; // catálogo para el select de "Asignar receta"

  // UI State
  loading = false;
  error: string | null = null;
  filtro = '';

  // Modales
  mostrarModalDetalle = false;
  mostrarModalNuevoEstudiante = false;
  editandoEstudiante = false;
  estudianteEditandoId: string | null = null;
  guardandoEstudiante = false;
  mostrarModalAsignarReceta = false;
  recetaSeleccionadaId: number | null = null;
  asignandoReceta = false;

  // Formulario Nuevo / Editar Estudiante
  nuevoEstudiante = {
    codigo_estudiante: '',
    nombre: '',
    apellido: '',
    email: '',
    titulacion_id: null as number | null,
    cedula: '',
    fecha_nacimiento: '', // yyyy-mm-dd, viene de un <input type="date">
    contrasena: ''
  };

  // Foto tipo carnet (requisito institucional de inscripción)
  fotoSeleccionada: File | null = null;
  subiendoFoto = false;

  // Reemplazo de foto desde el expediente (estudiante ya existente)
  subiendoFotoExpediente = false;

  get titulacionOptions(): { label: string; value: number }[] {
    return this.titulaciones.map(t => ({ label: t.nombre_titulacion, value: t.titulacion_id }));
  }

  get recetaOptions(): { label: string; value: number }[] {
    return this.catalogoRecetas.map(r => ({ label: r.nombre, value: r.receta_id }));
  }

  get nombreTitulacionSeleccionado(): string {
    const t = this.titulaciones.find(t => t.titulacion_id === this.estudianteSeleccionado?.titulacion_id);
    return t?.nombre_titulacion || 'Sin titulación asignada';
  }

  /** URL absoluta de la foto (el backend la sirve como estático fuera de /api). */
  urlFoto(fotoRuta: string | null | undefined): string {
    if (!fotoRuta) return '';
    const raiz = APP_CONFIG.apiUrl.replace(/\/api\/?$/, '');
    return `${raiz}${fotoRuta}`;
  }

  constructor(
    private estudiantesService: EstudiantesService,
    private recetasService: RecetasService,
    private titulacionesService: TitulacionesService,
    private notif: NotificacionService,
    private confirmacion: ConfirmationService
  ) {}

  ngOnInit(): void {
    this.cargarEstudiantes();
    this.cargarTitulaciones();
    this.cargarCatalogoRecetas();
  }

  // --- CARGA DE DATOS ---

  cargarEstudiantes(): void {
    this.loading = true;
    this.error = null;
    this.estudiantesService.getEstudiantes().subscribe({
      next: (data) => {
        this.listaEstudiantes = data;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error al cargar estudiantes', err);
        this.error = 'No se pudo conectar con el servidor.';
        this.loading = false;
      }
    });
  }

  cargarTitulaciones(): void {
    this.titulacionesService.obtenerTitulaciones().subscribe({
      next: (data) => (this.titulaciones = data),
      error: (err) => console.error('Error al cargar titulaciones', err)
    });
  }

  cargarCatalogoRecetas(): void {
    this.recetasService.obtenerRecetas().subscribe({
      next: (data) => (this.catalogoRecetas = data),
      error: (err) => console.error('Error al cargar catálogo de recetas', err)
    });
  }

  // --- BUSCADOR ---

  get estudiantesFiltrados() {
    if (!this.filtro) return this.listaEstudiantes;
    const busqueda = this.filtro.toLowerCase();
    return this.listaEstudiantes.filter(e =>
      e.nombre?.toLowerCase().includes(busqueda) ||
      e.apellido?.toLowerCase().includes(busqueda) ||
      e.codigo_estudiante?.toLowerCase().includes(busqueda) ||
      String(e.cedula || e.estudiante_id || '').toLowerCase().includes(busqueda) ||
      e.email?.toLowerCase().includes(busqueda)
    );
  }

  saldoSeverity(saldo: number): 'warn' | 'success' {
    return saldo > 0 ? 'warn' : 'success';
  }

  // --- GESTIÓN DE EXPEDIENTE (MODAL) ---

  verExpediente(estudiante: any): void {
    this.estudianteSeleccionado = estudiante;
    this.loading = true;

    this.estudiantesService.getPerfilCompleto(estudiante.estudiante_id).subscribe({
      next: (res) => {
        this.recetasDelEstudiante = res.recetas || [];
        // Refresca con los datos más recientes del estudiante (ej. foto_ruta tras un cambio)
        if (res.estudiante) {
          this.estudianteSeleccionado = { ...this.estudianteSeleccionado, ...res.estudiante };
        }
        this.mostrarModalDetalle = true;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error al cargar expediente', err);
        this.loading = false;
        this.notif.error('Error al cargar las recetas del estudiante');
      }
    });
  }

  /** Sube/reemplaza la foto del estudiante que está actualmente abierto en el expediente. */
  onCambiarFotoExpediente(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0 || !this.estudianteSeleccionado) return;

    const archivo = input.files[0];
    this.subiendoFotoExpediente = true;

    this.estudiantesService.subirFoto(this.estudianteSeleccionado.estudiante_id, archivo).subscribe({
      next: (res) => {
        this.subiendoFotoExpediente = false;
        this.notif.exito('Foto actualizada correctamente.');
        this.estudianteSeleccionado.foto_ruta = res?.foto_ruta || this.estudianteSeleccionado.foto_ruta;
        // Refleja el cambio también en la tabla, sin esperar a recargar todo
        const enLista = this.listaEstudiantes.find(e => e.estudiante_id === this.estudianteSeleccionado.estudiante_id);
        if (enLista) enLista.foto_ruta = this.estudianteSeleccionado.foto_ruta;
      },
      error: (err) => {
        this.subiendoFotoExpediente = false;
        this.notif.error(err?.error?.error || 'No se pudo actualizar la foto.');
      }
    });

    input.value = ''; // permite volver a seleccionar el mismo archivo si hace falta
  }

  // --- ACCIONES DE ADMINISTRADOR ---

  abrirModalNuevoEstudiante(): void {
    this.editandoEstudiante = false;
    this.estudianteEditandoId = null;
    this.nuevoEstudiante = {
      codigo_estudiante: '',
      nombre: '',
      apellido: '',
      email: '',
      titulacion_id: null,
      cedula: '',
      fecha_nacimiento: '',
      contrasena: ''
    };
    this.mostrarModalNuevoEstudiante = true;
  }

  abrirModalEditarEstudiante(est: any): void {
    this.editandoEstudiante = true;
    this.estudianteEditandoId = String(est.estudiante_id);
    const fechaIso = est.fecha_nacimiento ? String(est.fecha_nacimiento).slice(0, 10) : '';
    this.nuevoEstudiante = {
      codigo_estudiante: est.codigo_estudiante || '',
      nombre: est.nombre || '',
      apellido: est.apellido || '',
      email: est.email || '',
      titulacion_id: est.titulacion_id ?? null,
      cedula: est.cedula || String(est.estudiante_id || ''),
      fecha_nacimiento: fechaIso,
      contrasena: ''
    };
    this.mostrarModalNuevoEstudiante = true;
  }

  crearEstudiante(): void {
    if (this.guardandoEstudiante) return;

    if (!this.nuevoEstudiante.nombre?.trim() || !this.nuevoEstudiante.apellido?.trim() ||
        !this.nuevoEstudiante.email?.trim() || !this.nuevoEstudiante.titulacion_id ||
        !this.nuevoEstudiante.cedula?.trim()) {
      this.notif.advertencia('Completa los campos obligatorios: Cédula, Nombre, Apellido, Email y Titulación.');
      return;
    }

    if (this.editandoEstudiante && !this.nuevoEstudiante.codigo_estudiante?.trim()) {
      this.notif.advertencia('El código de estudiante es obligatorio.');
      return;
    }

    this.guardandoEstudiante = true;

    if (this.editandoEstudiante && this.estudianteEditandoId) {
      this.estudiantesService.actualizarEstudiante(this.estudianteEditandoId, this.nuevoEstudiante).subscribe({
        next: () => {
          this.guardandoEstudiante = false;
          this.notif.exito('Estudiante actualizado correctamente');
          if (this.fotoSeleccionada) {
            this.subirFotoTrasCrear(this.estudianteEditandoId!);
          } else {
            this.cargarEstudiantes();
            this.cerrarModal();
          }
        },
        error: (err) => {
          this.guardandoEstudiante = false;
          this.notif.error(err?.error?.error || 'No se pudo actualizar el estudiante');
        }
      });
      return;
    }

    this.estudiantesService.createEstudiante({
      ...this.nuevoEstudiante,
      usuario_id: this.nuevoEstudiante.cedula.trim()
    }).subscribe({
      next: (res) => {
        this.guardandoEstudiante = false;
        this.notif.exito(res?.message || 'Estudiante registrado exitosamente');
        const nuevoId = res?.estudiante?.estudiante_id;
        if (nuevoId && this.fotoSeleccionada) {
          this.subirFotoTrasCrear(nuevoId);
        } else {
          this.cargarEstudiantes();
          this.cerrarModal();
        }
      },
      error: (err) => {
        this.guardandoEstudiante = false;
        this.notif.error(err?.error?.error || err?.error?.message || 'Error al crear estudiante');
      }
    });
  }

  confirmarEliminarEstudiante(est: any): void {
    this.confirmacion.confirm({
      header: 'Eliminar Estudiante',
      message: `¿Seguro que deseas eliminar el registro de ${est.nombre} ${est.apellido}? Si tiene cobros, matrículas o recetas vinculadas, el sistema impedirá el borrado.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => {
        this.estudiantesService.eliminarEstudiante(est.estudiante_id).subscribe({
          next: (res) => {
            this.notif.exito(res?.message || 'Estudiante eliminado correctamente.');
            this.cargarEstudiantes();
          },
          error: (err) => {
            this.notif.error(err?.error?.error || 'No se pudo eliminar el estudiante.');
          }
        });
      }
    });
  }

  onFotoSeleccionada(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.fotoSeleccionada = input.files[0];
    }
  }

  private subirFotoTrasCrear(estudianteId: string | number): void {
    this.subiendoFoto = true;
    this.estudiantesService.subirFoto(estudianteId, this.fotoSeleccionada!).subscribe({
      next: () => {
        this.subiendoFoto = false;
        this.cargarEstudiantes();
        this.cerrarModal();
      },
      error: (err) => {
        this.subiendoFoto = false;
        this.notif.error('El estudiante se creó, pero la foto no se pudo subir: ' + (err?.error?.error || err.message));
        this.cargarEstudiantes();
        this.cerrarModal();
      }
    });
  }

  abrirModalAsignarReceta(): void {
    this.recetaSeleccionadaId = null;
    this.mostrarModalAsignarReceta = true;
  }

  cerrarModalAsignarReceta(): void {
    this.mostrarModalAsignarReceta = false;
    this.recetaSeleccionadaId = null;
  }

  confirmarAsignarReceta(): void {
    if (!this.recetaSeleccionadaId || !this.estudianteSeleccionado) {
      this.notif.advertencia('Selecciona una receta.');
      return;
    }

    const receta = this.catalogoRecetas.find(r => r.receta_id === this.recetaSeleccionadaId);
    const cruzaTitulacion = receta?.titulacion_id && this.estudianteSeleccionado.titulacion_id
      && receta.titulacion_id !== this.estudianteSeleccionado.titulacion_id;

    if (cruzaTitulacion) {
      this.confirmacion.confirm({
        header: 'Receta de otra titulación',
        message: `"${receta.nombre}" pertenece a una titulación distinta a la de ${this.estudianteSeleccionado.nombre} ${this.estudianteSeleccionado.apellido} (${this.nombreTitulacionSeleccionado}). ¿Confirmas que quieres asignarla de todas formas?`,
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: 'Sí, asignar',
        rejectLabel: 'Cancelar',
        acceptButtonStyleClass: 'p-button-warning',
        rejectButtonStyleClass: 'p-button-text',
        accept: () => this.ejecutarAsignacionReceta()
      });
      return;
    }

    this.ejecutarAsignacionReceta();
  }

  private ejecutarAsignacionReceta(): void {
    this.asignandoReceta = true;
    this.recetasService.asignarReceta(this.recetaSeleccionadaId!, this.estudianteSeleccionado.estudiante_id)
      .subscribe({
        next: () => {
          this.notif.exito('Receta vinculada correctamente');
          this.asignandoReceta = false;
          this.cerrarModalAsignarReceta();
          this.verExpediente(this.estudianteSeleccionado); // Refrescar lista de recetas en el modal
        },
        error: (err) => {
          this.asignandoReceta = false;
          this.notif.error('Error al asignar receta: ' + (err?.error?.error || err.message));
        }
      });
  }

  // --- CIERRE DE MODALES ---

  cerrarModal(): void {
    this.mostrarModalDetalle = false;
    this.mostrarModalNuevoEstudiante = false;
    this.editandoEstudiante = false;
    this.estudianteEditandoId = null;
    this.estudianteSeleccionado = null;
    this.recetasDelEstudiante = [];
    this.fotoSeleccionada = null;
    this.nuevoEstudiante = {
      codigo_estudiante: '',
      nombre: '',
      apellido: '',
      email: '',
      titulacion_id: null,
      cedula: '',
      fecha_nacimiento: '',
      contrasena: ''
    };
  }
}
