import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EstudiantesService } from './../../../../services/estudiantes/estudiantes.service';
import { RecetasService } from './../../../../services/recetas/recetas.service';
import { TitulacionesService } from './../../../../services/titulaciones/titulaciones.service';
import { HorariosService } from './../../../../services/horarios/horarios.service';
import { ParametrosService } from './../../../../services/parametros/parametros.service';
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
import { MultiSelectModule } from 'primeng/multiselect';
import { MessageModule } from 'primeng/message';
import { TooltipModule } from 'primeng/tooltip';
import { DividerModule } from 'primeng/divider';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ProgressBarModule } from 'primeng/progressbar';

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
    MultiSelectModule,
    MessageModule,
    TooltipModule,
    DividerModule,
    ConfirmDialogModule,
    ProgressBarModule,
  ],
  providers: [ConfirmationService],
  templateUrl: './estudiantes.component.html',
  styleUrl: './estudiantes.component.css'
})
export class EstudiantesComponent implements OnInit {
  // Datos
  listaEstudiantes: any[] = [];
  recetasDelEstudiante: any[] = [];
  avanceMalla: any = null;
  avancesMalla: any[] = [];
  indiceMallaActiva = 0;
  grupoSeleccionadoPorAsig: { [asigId: number]: number | null } = {};
  matriculandoAsigId: number | null = null;
  calificandoAsigId: number | null = null;
  cambiandoEstadoId: string | null = null;
  estudianteSeleccionado: any = null;
  titulaciones: any[] = []; // catálogo para el select del modal de registro
  maxTitulacionesPermitidas = 3;
  catalogoRecetas: any[] = []; // catálogo para el select de "Asignar receta"

  // UI State
  loading = false;
  error: string | null = null;
  filtro = '';
  filtroEstado: 'ACTIVOS' | 'INACTIVOS' | 'TODOS' = 'ACTIVOS';
  estadoFiltroOptions = [
    { label: 'Solo activos', value: 'ACTIVOS' },
    { label: 'Solo inactivos', value: 'INACTIVOS' },
    { label: 'Todos los estados', value: 'TODOS' }
  ];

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
    titulaciones_ids: [] as number[],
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
    if (this.estudianteSeleccionado?.nombres_titulaciones) {
      return this.estudianteSeleccionado.nombres_titulaciones;
    }
    const t = this.titulaciones.find(t => t.titulacion_id === this.estudianteSeleccionado?.titulacion_id);
    return t?.nombre_titulacion || 'Sin titulación asignada';
  }

  seleccionarMallaExpediente(idx: number): void {
    if (idx < 0 || idx >= this.avancesMalla.length) return;
    this.indiceMallaActiva = idx;
    this.avanceMalla = this.avancesMalla[idx];
    this.precargarGruposRapidos();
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
    private horariosService: HorariosService,
    private parametrosService: ParametrosService,
    private notif: NotificacionService,
    private confirmacion: ConfirmationService
  ) {}

  ngOnInit(): void {
    this.cargarEstudiantes();
    this.cargarTitulaciones();
    this.cargarCatalogoRecetas();
    this.parametrosService.obtenerCatalogo().subscribe({
      next: (cat: any) => {
        const max = Number(cat?.config_general?.max_titulaciones_estudiante);
        if (Number.isInteger(max) && max >= 1) {
          this.maxTitulacionesPermitidas = max;
        }
      },
      error: () => {}
    });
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
    const busqueda = this.filtro.trim().toLowerCase();
    return this.listaEstudiantes.filter(e => {
      const esActivo = e.activo !== false;
      if (this.filtroEstado === 'ACTIVOS' && !esActivo) return false;
      if (this.filtroEstado === 'INACTIVOS' && esActivo) return false;
      if (!busqueda) return true;
      return (
        e.nombre?.toLowerCase().includes(busqueda) ||
        e.apellido?.toLowerCase().includes(busqueda) ||
        e.codigo_estudiante?.toLowerCase().includes(busqueda) ||
        String(e.cedula || e.estudiante_id || '').toLowerCase().includes(busqueda) ||
        e.email?.toLowerCase().includes(busqueda)
      );
    });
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
        this.avancesMalla = Array.isArray(res.avancesMalla) && res.avancesMalla.length > 0
          ? res.avancesMalla
          : (res.avanceMalla ? [res.avanceMalla] : []);
        this.indiceMallaActiva = Math.min(this.indiceMallaActiva, Math.max(0, this.avancesMalla.length - 1));
        this.avanceMalla = this.avancesMalla[this.indiceMallaActiva] || res.avanceMalla || null;
        this.precargarGruposRapidos();
        // Refresca con los datos más recientes del estudiante (ej. foto_ruta o estado activo)
        if (res.estudiante) {
          this.estudianteSeleccionado = { ...this.estudianteSeleccionado, ...res.estudiante };
        }
        this.mostrarModalDetalle = true;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error al cargar expediente', err);
        this.loading = false;
        this.notif.error('Error al cargar el expediente del estudiante');
      }
    });
  }

  private precargarGruposRapidos(): void {
    this.grupoSeleccionadoPorAsig = {};
    if (!this.avanceMalla?.niveles) return;
    for (const niv of this.avanceMalla.niveles) {
      for (const asig of niv.asignaturas || []) {
        const disponibles = (asig.grupos_disponibles || []).filter((g: any) => g.cupos_disponibles > 0);
        const primero = disponibles[0] || asig.grupos_disponibles?.[0] || null;
        if (primero) {
          this.grupoSeleccionadoPorAsig[asig.asignatura_id] = primero.horario_id;
        }
      }
    }
  }

  opcionesGruposAsignatura(asig: any): { label: string; value: number; disabled?: boolean }[] {
    return (asig.grupos_disponibles || []).map((g: any) => ({
      label: `${g.periodo_academico}${g.es_periodo_activo ? ' ★' : ''} · ${g.dias_texto} ${g.hora_inicio}-${g.hora_fin} · ${g.aula} (${g.alumnos_matriculados}/${g.cupo_maximo})`,
      value: g.horario_id,
      disabled: g.cupos_disponibles <= 0
    }));
  }

  estadoNivelLabel(estado: string): string {
    switch (estado) {
      case 'COMPLETADO': return 'Completado';
      case 'EN_CURSO': return 'En curso';
      case 'DISPONIBLE': return 'Listo para matricular';
      default: return 'Nivel futuro';
    }
  }

  estadoNivelSeverity(estado: string): 'success' | 'info' | 'warn' | 'secondary' {
    switch (estado) {
      case 'COMPLETADO': return 'success';
      case 'EN_CURSO': return 'info';
      case 'DISPONIBLE': return 'warn';
      default: return 'secondary';
    }
  }

  estadoAsignaturaSeverity(estado: string): 'success' | 'info' | 'danger' | 'secondary' {
    switch (estado) {
      case 'APROBADO': return 'success';
      case 'CURSANDO': return 'info';
      case 'REPROBADO': return 'danger';
      default: return 'secondary';
    }
  }

  matricularRapido(asig: any, forzar = false): void {
    if (!this.estudianteSeleccionado || this.matriculandoAsigId) return;
    const horarioId = this.grupoSeleccionadoPorAsig[asig.asignatura_id];
    if (!horarioId) {
      this.notif.advertencia('Selecciona un grupo/horario disponible para matricular.');
      return;
    }

    this.matriculandoAsigId = asig.asignatura_id;
    this.horariosService.matricularEstudiante(horarioId, String(this.estudianteSeleccionado.estudiante_id), forzar).subscribe({
      next: (res) => {
        this.matriculandoAsigId = null;
        this.notif.exito(res?.message || `Estudiante matriculado en ${asig.nombre_asignatura}.`);
        this.verExpediente(this.estudianteSeleccionado);
      },
      error: (err) => {
        this.matriculandoAsigId = null;
        if (err?.error?.tipo === 'CRUCE_HORARIO_ESTUDIANTE' && !forzar) {
          this.confirmacion.confirm({
            header: 'Cruce de horario detectado',
            message: `${err.error.error} ¿Deseas matricular al estudiante de todas formas en "${asig.nombre_asignatura}"?`,
            icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Matricular de todas formas',
            rejectLabel: 'Cancelar',
            acceptButtonStyleClass: 'p-button-warning',
            rejectButtonStyleClass: 'p-button-text',
            accept: () => this.matricularRapido(asig, true)
          });
          return;
        }
        this.notif.error(err?.error?.error || 'No se pudo matricular en esta asignatura.');
      }
    });
  }

  aprobarAsignaturaRapido(asig: any): void {
    if (!this.estudianteSeleccionado || !asig.horario_id || this.calificandoAsigId) return;
    this.confirmacion.confirm({
      header: 'Aprobar asignatura',
      message: `¿Confirmas marcar "${asig.nombre_asignatura}" como APROBADA para ${this.estudianteSeleccionado.nombre} ${this.estudianteSeleccionado.apellido}? Esto desbloqueará el siguiente nivel si completa las materias obligatorias.`,
      icon: 'pi pi-check-circle',
      acceptLabel: 'Sí, aprobar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-success',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => {
        this.calificandoAsigId = asig.asignatura_id;
        this.horariosService.actualizarEstadoAcademico(
          asig.horario_id,
          String(this.estudianteSeleccionado.estudiante_id),
          'APROBADO'
        ).subscribe({
          next: (res) => {
            this.calificandoAsigId = null;
            this.notif.exito(res?.message || `"${asig.nombre_asignatura}" marcada como aprobada.`);
            this.verExpediente(this.estudianteSeleccionado);
          },
          error: (err) => {
            this.calificandoAsigId = null;
            this.notif.error(err?.error?.error || 'No se pudo aprobar la asignatura.');
          }
        });
      }
    });
  }

  confirmarCambiarEstado(est: any): void {
    const seraActivo = est.activo === false;
    this.confirmacion.confirm({
      header: seraActivo ? 'Reactivar estudiante' : 'Desactivar estudiante',
      message: seraActivo
        ? `¿Deseas reactivar la cuenta de ${est.nombre} ${est.apellido}? Podrá iniciar sesión y matricularse nuevamente.`
        : `¿Deseas desactivar la cuenta de ${est.nombre} ${est.apellido}? Se conservará todo su historial de cobros, matrículas y notas, pero no podrá iniciar sesión ni matricularse.`,
      icon: seraActivo ? 'pi pi-check-circle' : 'pi pi-ban',
      acceptLabel: seraActivo ? 'Sí, reactivar' : 'Sí, desactivar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: seraActivo ? 'p-button-success' : 'p-button-warning',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => {
        this.cambiandoEstadoId = String(est.estudiante_id);
        this.estudiantesService.cambiarEstado(est.estudiante_id, seraActivo).subscribe({
          next: (res) => {
            this.cambiandoEstadoId = null;
            this.notif.exito(res?.message || (seraActivo ? 'Cuenta reactivada.' : 'Cuenta desactivada.'));
            const enLista = this.listaEstudiantes.find(x => String(x.estudiante_id) === String(est.estudiante_id));
            if (enLista) enLista.activo = seraActivo;
            if (this.estudianteSeleccionado && String(this.estudianteSeleccionado.estudiante_id) === String(est.estudiante_id)) {
              this.estudianteSeleccionado.activo = seraActivo;
            }
          },
          error: (err) => {
            this.cambiandoEstadoId = null;
            this.notif.error(err?.error?.error || 'No se pudo actualizar el estado de la cuenta.');
          }
        });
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
      titulaciones_ids: [],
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
    const idsActuales: number[] = Array.isArray(est.titulaciones_ids) && est.titulaciones_ids.length > 0
      ? est.titulaciones_ids.map((x: any) => Number(x))
      : (est.titulacion_id ? [Number(est.titulacion_id)] : []);
    this.nuevoEstudiante = {
      codigo_estudiante: est.codigo_estudiante || '',
      nombre: est.nombre || '',
      apellido: est.apellido || '',
      email: est.email || '',
      titulacion_id: idsActuales[0] ?? null,
      titulaciones_ids: idsActuales,
      cedula: est.cedula || String(est.estudiante_id || ''),
      fecha_nacimiento: fechaIso,
      contrasena: ''
    };
    this.mostrarModalNuevoEstudiante = true;
  }

  crearEstudiante(): void {
    if (this.guardandoEstudiante) return;

    const titsSeleccionadas = (this.nuevoEstudiante.titulaciones_ids || []).map(Number).filter(Boolean);
    if (!this.nuevoEstudiante.nombre?.trim() || !this.nuevoEstudiante.apellido?.trim() ||
        !this.nuevoEstudiante.email?.trim() || titsSeleccionadas.length === 0 ||
        !this.nuevoEstudiante.cedula?.trim()) {
      this.notif.advertencia('Completa los campos obligatorios: Cédula, Nombre, Apellido, Email y al menos una Titulación.');
      return;
    }
    if (titsSeleccionadas.length > this.maxTitulacionesPermitidas) {
      this.notif.advertencia(`Un estudiante puede cursar máximo ${this.maxTitulacionesPermitidas} titulación(es) simultáneamente.`);
      return;
    }

    if (this.editandoEstudiante && !this.nuevoEstudiante.codigo_estudiante?.trim()) {
      this.notif.advertencia('El código de estudiante es obligatorio.');
      return;
    }

    const payload = {
      ...this.nuevoEstudiante,
      titulacion_id: titsSeleccionadas[0],
      titulaciones_ids: titsSeleccionadas
    };

    this.guardandoEstudiante = true;

    if (this.editandoEstudiante && this.estudianteEditandoId) {
      this.estudiantesService.actualizarEstudiante(this.estudianteEditandoId, payload).subscribe({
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
      ...payload,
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
            const msg = err?.error?.error || 'No se pudo eliminar el estudiante.';
            if (err?.status === 409 && est.activo !== false) {
              this.confirmacion.confirm({
                header: 'Estudiante con historial registrado',
                message: `${msg} ¿Deseas desactivar su cuenta ahora mismo?`,
                icon: 'pi pi-ban',
                acceptLabel: 'Desactivar cuenta',
                rejectLabel: 'Cerrar',
                acceptButtonStyleClass: 'p-button-warning',
                rejectButtonStyleClass: 'p-button-text',
                accept: () => {
                  this.estudiantesService.cambiarEstado(est.estudiante_id, false).subscribe({
                    next: (r) => {
                      this.notif.exito(r?.message || 'Cuenta desactivada correctamente.');
                      this.cargarEstudiantes();
                    },
                    error: (e2) => this.notif.error(e2?.error?.error || 'No se pudo desactivar la cuenta.')
                  });
                }
              });
              return;
            }
            this.notif.error(msg);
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
    const titsEst: number[] = Array.isArray(this.estudianteSeleccionado?.titulaciones_ids) && this.estudianteSeleccionado.titulaciones_ids.length > 0
      ? this.estudianteSeleccionado.titulaciones_ids.map(Number)
      : (this.estudianteSeleccionado?.titulacion_id ? [Number(this.estudianteSeleccionado.titulacion_id)] : []);
    const cruzaTitulacion = receta?.titulacion_id && titsEst.length > 0
      && !titsEst.includes(Number(receta.titulacion_id));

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
    this.avanceMalla = null;
    this.avancesMalla = [];
    this.indiceMallaActiva = 0;
    this.grupoSeleccionadoPorAsig = {};
    this.fotoSeleccionada = null;
    this.nuevoEstudiante = {
      codigo_estudiante: '',
      nombre: '',
      apellido: '',
      email: '',
      titulacion_id: null,
      titulaciones_ids: [],
      cedula: '',
      fecha_nacimiento: '',
      contrasena: ''
    };
  }
}
