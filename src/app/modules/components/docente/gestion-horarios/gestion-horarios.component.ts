import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HorariosService } from '../../../../services/horarios/horarios.service';
import { AsignaturasService } from '../../../../services/asignaturas/asignaturas.service';
import { UsuariosService } from '../../../../services/usuarios/usuarios.service';
import { EstudiantesService } from '../../../../services/estudiantes/estudiantes.service';
import { AuthService } from '../../../../services/auth.service';
import { NotificacionService } from '../../../../services/notificacion/notificacion.service';
import { ParametrosService } from '../../../../services/parametros/parametros.service';
import { SpinnerComponent } from '../../../../shared/spinner/spinner.component';

import { ConfirmationService } from 'primeng/api';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { ToolbarModule } from 'primeng/toolbar';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { MessageModule } from 'primeng/message';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TooltipModule } from 'primeng/tooltip';
import { ToggleSwitchModule } from 'primeng/toggleswitch';

@Component({
  selector: 'app-gestion-horarios',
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
    InputTextModule,
    SelectModule,
    MessageModule,
    ConfirmDialogModule,
    TooltipModule,
    ToggleSwitchModule,
  ],
  providers: [ConfirmationService],
  templateUrl: './gestion-horarios.component.html',
  styleUrl: './gestion-horarios.component.css'
})
export class GestionHorariosComponent implements OnInit {

  horarios: any[] = [];
  asignaturas: any[] = [];
  docentes: any[] = []; // solo se usa si el usuario actual es Admin
  estudiantes: any[] = []; // catálogo completo, para matricular por grupo

  esAdmin = false;
  loading = true;
  error: string | null = null;

  // Filtros de vigencia y periodo académico
  filtroSoloVigentes = true;
  filtroPeriodo = '';

  mostrarModal = false;
  editandoId: number | null = null;
  guardandoHorario = false;

  diasSemana = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  diaOptions = this.diasSemana.map(d => ({ label: d, value: d }));
  modalidadOptions = [
    { label: 'Presencial', value: 'Presencial' },
    { label: 'Intensivo', value: 'Intensivo' },
    { label: 'Virtual', value: 'Virtual' },
    { label: 'Híbrida', value: 'Híbrida' }
  ];
  periodosCatalogo: string[] = ['2026-I', '2026-II', '2027-I'];
  periodoActivoDefault = '2026-II';

  diasSeleccionados: string[] = ['Lunes'];

  formHorario = {
    asignatura_id: null as number | null,
    docente_id: null as string | null, // solo aplica si esAdmin
    dia_semana: 'Lunes',
    hora_inicio: '',
    hora_fin: '',
    aula: '',
    modalidad: 'Presencial' as string,
    periodo_academico: '2026-II',
    vigente: true
  };

  get periodosOptions(): { label: string; value: string }[] {
    const set = new Set<string>(this.periodosCatalogo);
    if (this.periodoActivoDefault) set.add(this.periodoActivoDefault);
    for (const h of this.horarios) {
      if (h.periodo_academico) set.add(h.periodo_academico);
    }
    return [
      ...Array.from(set).sort().reverse().map(p => ({
        label: p === this.periodoActivoDefault ? `Periodo ${p} (Actual)` : `Periodo ${p}`,
        value: p
      })),
      { label: 'Todos los periodos', value: '' }
    ];
  }

  get horariosFiltrados(): any[] {
    return this.horarios.filter(h => {
      if (this.filtroSoloVigentes && h.vigente === false) return false;
      if (this.filtroPeriodo && (h.periodo_academico || '2026-II') !== this.filtroPeriodo) return false;
      return true;
    });
  }

  toggleDiaSeleccionado(dia: string): void {
    const idx = this.diasSeleccionados.indexOf(dia);
    if (idx >= 0) {
      if (this.diasSeleccionados.length > 1) {
        this.diasSeleccionados.splice(idx, 1);
      }
    } else {
      this.diasSeleccionados.push(dia);
    }
  }

  get asignaturaOptions(): { label: string; value: number }[] {
    return this.asignaturas.map(a => ({
      label: a.nivel ? `[${a.nivel}] ${a.nombre_asignatura}` : a.nombre_asignatura,
      value: a.asignatura_id
    }));
  }

  get docenteOptions(): { label: string; value: string }[] {
    return this.docentes.map(d => ({ label: d.nombre_completo, value: d.usuario_id }));
  }

  // ─────────────────── MATRÍCULA (asignar estudiantes a un grupo) ─────
  mostrarModalMatricula = false;
  cargandoMatricula = false;
  horarioMatriculaId: number | null = null;
  horarioMatriculaNombre = '';
  horarioMatriculaDiasGrupo = '';
  horarioMatriculaTitulacionId: number | null = null;
  estudiantesMatriculados: any[] = [];
  estudianteAMatricular: string | null = null;
  guardandoMatricula = false;
  estadoAcademicoOptions = [
    { label: 'Cursando', value: 'CURSANDO' },
    { label: 'Aprobado', value: 'APROBADO' },
    { label: 'Reprobado', value: 'REPROBADO' }
  ];

  private estudiantePerteneceATitulacion(e: any, titulacionId: number | null): boolean {
    if (!titulacionId || !e) return false;
    const ids: number[] = Array.isArray(e.titulaciones_ids) && e.titulaciones_ids.length > 0
      ? e.titulaciones_ids.map(Number)
      : (e.titulacion_id ? [Number(e.titulacion_id)] : []);
    return ids.includes(Number(titulacionId));
  }

  // Se excluyen los que ya están matriculados en este bloque y se priorizan quienes cursan la titulación del grupo.
  get estudiantesDisponiblesOptions(): { label: string; value: string; otraTitulacion: boolean; nombreTitulacion: string }[] {
    const yaMatriculadosIds = new Set(this.estudiantesMatriculados.map(e => String(e.estudiante_id)));
    return this.estudiantes
      .filter(e => !yaMatriculadosIds.has(String(e.estudiante_id)))
      .sort((a, b) => {
        const aCoincide = this.estudiantePerteneceATitulacion(a, this.horarioMatriculaTitulacionId) ? 0 : 1;
        const bCoincide = this.estudiantePerteneceATitulacion(b, this.horarioMatriculaTitulacionId) ? 0 : 1;
        return aCoincide - bCoincide;
      })
      .map(e => ({
        label: `${e.apellido} ${e.nombre} (${e.codigo_estudiante})${e.cedula ? ' · CI ' + e.cedula : ''}`,
        value: e.estudiante_id,
        otraTitulacion: Boolean(this.horarioMatriculaTitulacionId) && !this.estudiantePerteneceATitulacion(e, this.horarioMatriculaTitulacionId),
        nombreTitulacion: e.nombres_titulaciones || e.nombre_titulacion || 'Otra titulación'
      }));
  }

  constructor(
    private horariosService: HorariosService,
    private asignaturasService: AsignaturasService,
    private usuariosService: UsuariosService,
    private estudiantesService: EstudiantesService,
    private authService: AuthService,
    private notif: NotificacionService,
    private confirmacion: ConfirmationService,
    private parametrosService: ParametrosService
  ) { }

  ngOnInit(): void {
    this.esAdmin = this.authService.getRoleFromToken() === 1;
    this.cargarCatalogoParametros();
    this.cargarHorarios();
    this.cargarAsignaturas();
    this.cargarEstudiantes();
    if (this.esAdmin) {
      this.cargarDocentes();
    }
  }

  cargarCatalogoParametros(): void {
    this.parametrosService.obtenerCatalogo().subscribe({
      next: (cat: any) => {
        if (cat?.modalidades?.length) {
          this.modalidadOptions = cat.modalidades.map((m: string) => ({ label: m, value: m }));
        }
        if (cat?.periodos_academicos?.length) {
          this.periodosCatalogo = cat.periodos_academicos;
        }
        const periodoActivo = cat?.config_general?.periodo_activo || cat?.config?.periodo_activo;
        if (periodoActivo) {
          this.periodoActivoDefault = periodoActivo;
          this.formHorario.periodo_academico = periodoActivo;
          if (!this.filtroPeriodo) {
            this.filtroPeriodo = periodoActivo;
          }
        }
      },
      error: () => { /* usa fallback */ }
    });
  }

  private unificarHorariosPorGrupo(filas: any[]): any[] {
    const ordenDias: Record<string, number> = {
      'Lunes': 1, 'Martes': 2, 'Miércoles': 3, 'Jueves': 4, 'Viernes': 5, 'Sábado': 6, 'Domingo': 7
    };
    const mapa = new Map<string, any>();

    for (const f of filas || []) {
      const clave = f.grupo_codigo || `H-${f.horario_id}`;
      const existente = mapa.get(clave);
      if (!existente) {
        const diasIniciales = f.dias_grupo
          ? String(f.dias_grupo).split(',').map((d: string) => d.trim()).filter(Boolean)
          : [f.dia_semana];
        const diasUnicos = Array.from(new Set(diasIniciales)).sort((a, b) => (ordenDias[a] || 99) - (ordenDias[b] || 99));
        mapa.set(clave, {
          ...f,
          dias_lista: diasUnicos,
          dias_grupo: diasUnicos.join(', ')
        });
      } else {
        const lista: string[] = existente.dias_lista || [existente.dia_semana];
        if (!lista.includes(f.dia_semana)) {
          lista.push(f.dia_semana);
          lista.sort((a, b) => (ordenDias[a] || 99) - (ordenDias[b] || 99));
        }
        existente.dias_lista = lista;
        existente.dias_grupo = lista.join(', ');
      }
    }

    return Array.from(mapa.values());
  }

  cargarHorarios(): void {
    this.loading = true;
    this.error = null;

    this.horariosService.obtenerHorarios().subscribe({
      next: (data) => {
        this.horarios = this.unificarHorariosPorGrupo(data);
        this.loading = false;
      },
      error: (err) => {
        console.error('Error al cargar horarios:', err);
        this.error = 'No se pudieron cargar los horarios.';
        this.loading = false;
      }
    });
  }

  cargarAsignaturas(): void {
    this.asignaturasService.obtenerAsignaturas().subscribe({
      next: (data) => (this.asignaturas = data),
      error: (err) => console.error('Error al cargar asignaturas:', err)
    });
  }

  cargarDocentes(): void {
    this.usuariosService.getUsuarios().subscribe({
      next: (data) => (this.docentes = data.filter((u: any) => u.rol_id === 2)),
      error: (err) => console.error('Error al cargar docentes:', err)
    });
  }

  cargarEstudiantes(): void {
    this.estudiantesService.getEstudiantes().subscribe({
      next: (data) => (this.estudiantes = data),
      error: (err) => console.error('Error al cargar estudiantes:', err)
    });
  }

  abrirModalNuevo(): void {
    this.editandoId = null;
    this.diasSeleccionados = ['Lunes'];
    this.formHorario = {
      asignatura_id: null,
      docente_id: null,
      dia_semana: 'Lunes',
      hora_inicio: '',
      hora_fin: '',
      aula: '',
      modalidad: 'Presencial',
      periodo_academico: '2026-II',
      vigente: true
    };
    this.mostrarModal = true;
  }

  abrirModalEditar(h: any): void {
    this.editandoId = h.horario_id;
    const dias = h.dias_lista && h.dias_lista.length > 0
      ? [...h.dias_lista]
      : (h.dias_grupo ? String(h.dias_grupo).split(',').map((d: string) => d.trim()).filter(Boolean) : [h.dia_semana]);
    this.diasSeleccionados = dias.length > 0 ? dias : [h.dia_semana];
    this.formHorario = {
      asignatura_id: h.asignatura_id,
      docente_id: h.docente_id || null,
      dia_semana: this.diasSeleccionados[0] || h.dia_semana,
      hora_inicio: h.hora_inicio ? String(h.hora_inicio).slice(0, 5) : '',
      hora_fin: h.hora_fin ? String(h.hora_fin).slice(0, 5) : '',
      aula: h.aula || '',
      modalidad: h.modalidad || 'Presencial',
      periodo_academico: h.periodo_academico || '2026-II',
      vigente: h.vigente !== false
    };
    this.mostrarModal = true;
  }

  cerrarModal(): void {
    this.mostrarModal = false;
    this.editandoId = null;
  }

  guardarHorario(forzar: boolean = false): void {
    if (this.guardandoHorario) return;
    if (!this.formHorario.asignatura_id || !this.formHorario.hora_inicio || !this.formHorario.hora_fin) {
      this.notif.info('Selecciona la asignatura y completa la hora de inicio y fin.');
      return;
    }

    if (this.diasSeleccionados.length === 0) {
      this.notif.advertencia('Selecciona al menos un día de la semana.');
      return;
    }

    if (this.formHorario.hora_fin <= this.formHorario.hora_inicio) {
      this.notif.advertencia('La hora de fin debe ser posterior a la hora de inicio.');
      return;
    }

    this.guardandoHorario = true;

    const payload = {
      ...this.formHorario,
      dia_semana: this.diasSeleccionados[0] || 'Lunes',
      dias_semana: this.diasSeleccionados,
      forzar
    };

    if (this.editandoId) {
        this.horariosService.actualizarHorario(this.editandoId, payload).subscribe({
          next: () => {
            this.guardandoHorario = false;
            this.notif.exito('Grupo/horario actualizado correctamente.');
            this.cerrarModal();
            this.cargarHorarios();
          },
          error: (err) => {
            this.guardandoHorario = false;
            if (err?.status === 409 && err?.error?.tipo === 'CRUCE_HORARIO_MATRICULADOS') {
              this.confirmacion.confirm({
                header: 'Cruce de horario en alumnos matriculados',
                message: `${err.error.error} ¿Quieres guardar el cambio de todas formas?`,
                icon: 'pi pi-exclamation-triangle',
                acceptLabel: 'Sí, guardar igual',
                rejectLabel: 'Cancelar',
                acceptButtonStyleClass: 'p-button-warning',
                rejectButtonStyleClass: 'p-button-text',
                accept: () => this.guardarHorario(true)
              });
              return;
            }
            this.notif.error('' + (err?.error?.error || 'No se pudo actualizar el horario.'));
          }
        });
        return;
      }

      this.horariosService.crearHorario(payload).subscribe({
        next: (resp) => {
          this.guardandoHorario = false;
          this.notif.exito(resp?.message || 'Horario creado correctamente.');
          this.cerrarModal();
          const nuevoId = resp?.horario?.horario_id;
          this.loading = true;
          this.horariosService.obtenerHorarios().subscribe({
            next: (data) => {
              this.horarios = this.unificarHorariosPorGrupo(data);
              this.loading = false;
                const creado = nuevoId ? this.horarios.find((h: any) => h.horario_id === nuevoId) : null;
                if (creado) {
                  this.abrirModalMatricula(creado);
                }
              },
              error: () => { this.error = 'No se pudieron recargar los horarios.'; this.loading = false; }
            });
        },
        error: (err) => {
          this.guardandoHorario = false;
          this.notif.error('' + (err?.error?.error || 'No se pudo crear el horario.'));
        }
      });
    }

    eliminarHorario(horario: any): void {
      const diasTexto = horario.dias_grupo || horario.dia_semana;
      this.confirmacion.confirm({
        header: 'Eliminar grupo / horario',
        message: `¿Eliminar el grupo de "${horario.nombre_asignatura}" (${diasTexto})?`,
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: 'Eliminar',
        rejectLabel: 'Cancelar',
        acceptButtonStyleClass: 'p-button-danger',
        rejectButtonStyleClass: 'p-button-text',
        accept: () => {
          this.horariosService.eliminarHorario(horario.horario_id).subscribe({
            next: () => { this.notif.exito('Horario eliminado.'); this.cargarHorarios(); },
            error: (err) => this.notif.error('' + (err?.error?.error || 'No se pudo eliminar el horario.'))
          });
        }
      });
    }

    // ─────────────────── MATRÍCULA ───────────────────────────

    abrirModalMatricula(horario: any): void {
      this.horarioMatriculaId = horario.horario_id;
      const diasLabel = horario.dias_grupo || horario.dia_semana;
      this.horarioMatriculaDiasGrupo = diasLabel;
      this.horarioMatriculaNombre = `${horario.nombre_asignatura} — ${diasLabel} ${horario.hora_inicio?.slice(0, 5)}-${horario.hora_fin?.slice(0, 5)}`;
      this.horarioMatriculaTitulacionId = horario.titulacion_id ?? null;
      this.estudianteAMatricular = null;
      this.cargarMatriculados();
      this.mostrarModalMatricula = true;
    }

    cargarMatriculados(): void {
      if(!this.horarioMatriculaId) return;
      this.cargandoMatricula = true;
      this.horariosService.obtenerEstudiantesDeHorario(this.horarioMatriculaId).subscribe({
        next: (data) => {
          this.estudiantesMatriculados = data;
          this.cargandoMatricula = false;
        },
        error: (err) => {
          console.error('Error al cargar matriculados:', err);
          this.notif.error('No se pudo cargar la lista de estudiantes matriculados.');
          this.cargandoMatricula = false;
        }
      });
    }

    cerrarModalMatricula(): void {
      this.mostrarModalMatricula = false;
      this.horarioMatriculaId = null;
      this.estudiantesMatriculados = [];
    }

    matricularEstudianteSeleccionado(): void {
      if(!this.horarioMatriculaId || !this.estudianteAMatricular) {
      this.notif.advertencia('Selecciona un estudiante para matricular.');
      return;
    }

    const estudiante = this.estudiantes.find(e => e.estudiante_id === this.estudianteAMatricular);
    const cruzaTitulacion = Boolean(this.horarioMatriculaTitulacionId)
      && Boolean(estudiante)
      && !this.estudiantePerteneceATitulacion(estudiante, this.horarioMatriculaTitulacionId);

    if (cruzaTitulacion) {
      this.confirmacion.confirm({
        header: 'Estudiante de otra titulación',
        message: `${estudiante.nombre} ${estudiante.apellido} pertenece a una titulación distinta a la de este grupo (${this.horarioMatriculaNombre}). ¿Confirmas que quieres matricularlo de todas formas?`,
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: 'Sí, matricular',
        rejectLabel: 'Cancelar',
        acceptButtonStyleClass: 'p-button-warning',
        rejectButtonStyleClass: 'p-button-text',
        accept: () => this.ejecutarMatricula()
      });
      return;
    }

    this.ejecutarMatricula();
  }

  private ejecutarMatricula(forzar: boolean = false): void {
    this.guardandoMatricula = true;
    this.horariosService.matricularEstudiante(this.horarioMatriculaId!, this.estudianteAMatricular!, forzar).subscribe({
      next: () => {
        this.notif.exito('Estudiante matriculado en el grupo.');
        this.estudianteAMatricular = null;
        this.guardandoMatricula = false;
        this.cargarMatriculados();
        this.cargarHorarios(); // refresca el contador de alumnos_matriculados en la tabla
      },
      error: (err) => {
        this.guardandoMatricula = false;

        // Cruce de horario del estudiante: "permitir + confirmar" (reenvía con forzar=true)
        if (err?.status === 409 && err?.error?.tipo === 'CRUCE_HORARIO_ESTUDIANTE') {
          const cruces = err.error.cruces || [];
          const detalle = cruces
            .map((c: any) => `${c.nombre_asignatura || 'otro grupo'} (${c.dia_semana} ${String(c.hora_inicio).slice(0, 5)}-${String(c.hora_fin).slice(0, 5)})`)
            .join(', ');
          this.confirmacion.confirm({
            header: 'Cruce de horario',
            message: `Este estudiante ya está matriculado en ${detalle}, que se cruza en día y hora con "${this.horarioMatriculaNombre}". ¿Confirmas que quieres matricularlo de todas formas?`,
            icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Sí, matricular igual',
            rejectLabel: 'Cancelar',
            acceptButtonStyleClass: 'p-button-warning',
            rejectButtonStyleClass: 'p-button-text',
            accept: () => this.ejecutarMatricula(true)
          });
          return;
        }

        this.notif.error(err?.error?.error || 'No se pudo matricular al estudiante.');
      }
    });
  }

  retirarEstudianteDelGrupo(estudiante: any): void {
    if (!this.horarioMatriculaId) return;
    this.confirmacion.confirm({
      header: 'Retirar estudiante',
      message: `¿Retirar a ${estudiante.nombre} ${estudiante.apellido} de este grupo?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Retirar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => {
        this.horariosService.retirarEstudiante(this.horarioMatriculaId!, estudiante.estudiante_id).subscribe({
          next: () => {
            this.notif.exito('Estudiante retirado del grupo.');
            this.cargarMatriculados();
            this.cargarHorarios();
          },
          error: (err) => this.notif.error(err?.error?.error || 'No se pudo retirar al estudiante.')
        });
      }
    });
  }

  cambiarEstadoAcademico(estudiante: any, nuevoEstado: string): void {
    if (!this.horarioMatriculaId || !nuevoEstado) return;
    this.horariosService.actualizarEstadoAcademico(this.horarioMatriculaId, estudiante.estudiante_id, nuevoEstado, estudiante.nota_final).subscribe({
      next: (res) => {
        estudiante.estado_academico = nuevoEstado;
        this.notif.exito(res?.mensaje || `Estado académico actualizado a ${nuevoEstado}.`);
      },
      error: (err) => {
        this.notif.error(err?.error?.error || 'No se pudo actualizar el estado académico.');
        this.cargarMatriculados();
      }
    });
  }
}
