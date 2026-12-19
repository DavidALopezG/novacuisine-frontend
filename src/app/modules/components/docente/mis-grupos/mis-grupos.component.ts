import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HorariosService } from '../../../../services/horarios/horarios.service';
import { AsignaturasService } from '../../../../services/asignaturas/asignaturas.service';
import { EstudiantesService } from '../../../../services/estudiantes/estudiantes.service';
import { ParametrosService } from '../../../../services/parametros/parametros.service';
import { NotificacionService } from '../../../../services/notificacion/notificacion.service';
import { SpinnerComponent } from '../../../../shared/spinner/spinner.component';

import { ConfirmationService } from 'primeng/api';
import { CardModule } from 'primeng/card';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { ToolbarModule } from 'primeng/toolbar';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { MessageModule } from 'primeng/message';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TooltipModule } from 'primeng/tooltip';

// Nota de diseño: en la BD actual no existe una tabla "grupos" separada. Cada
// bloque de horarios_clase (asignatura + día + hora + aula, asociado a este
// docente) se trata como "un grupo de clase". La matrícula real de estudiantes
// por grupo vive en la tabla matriculas_horario (estudiante_id <-> horario_id).
interface GrupoDocente {
  horario_id: number;
  asignatura_id: number;
  nombre_asignatura: string;
  titulacion_id: number | null;
  nivel?: string;
  nivel_orden?: number;
  dia_semana: string;
  dias_grupo?: string;
  dias_lista?: string[];
  grupo_codigo?: string;
  hora_inicio: string;
  hora_fin: string;
  aula: string | null;
  modalidad: string;
  periodo_academico?: string;
  vigente?: boolean;
  alumnos_matriculados: number;
  cupo_maximo: number;
}

// Cupo máximo por horario/grupo (regla institucional: máx. 6 estudiantes por horario).
// Se usa como respaldo si el backend aún no envía cupo_maximo en la respuesta.
const CUPO_MAXIMO_DEFAULT = 6;

@Component({
  selector: 'app-mis-grupos',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    SpinnerComponent,
    CardModule,
    TagModule,
    ButtonModule,
    DialogModule,
    ToolbarModule,
    InputTextModule,
    SelectModule,
    MessageModule,
    ConfirmDialogModule,
    TooltipModule,
  ],
  providers: [ConfirmationService],
  templateUrl: './mis-grupos.component.html',
  styleUrl: './mis-grupos.component.css'
})
export class MisGruposComponent implements OnInit {

  grupos: GrupoDocente[] = [];
  asignaturas: any[] = [];
  estudiantes: any[] = [];

  loading = true;
  error: string | null = null;

  diasSemana = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  diaOptions = this.diasSemana.map(d => ({ label: d, value: d }));
  modalidadOptions: { label: string; value: string }[] = [
    { label: 'Presencial', value: 'Presencial' },
    { label: 'Intensivo', value: 'Intensivo' },
    { label: 'Virtual', value: 'Virtual' }
  ];
  periodoActivoDefecto = '2026-II';

  estadoAcademicoOptions = [
    { label: 'Cursando', value: 'CURSANDO' },
    { label: 'Aprobado', value: 'APROBADO' },
    { label: 'Reprobado', value: 'REPROBADO' }
  ];

  // ── Modal crear/editar grupo ──────────────────────────────
  mostrarModal = false;
  editandoId: number | null = null; // null = creando, con valor = editando ese horario_id
  diasSeleccionados: string[] = ['Lunes'];

  formGrupo = {
    asignatura_id: null as number | null,
    dia_semana: 'Lunes',
    hora_inicio: '',
    hora_fin: '',
    aula: '',
    modalidad: 'Presencial' as string,
    periodo_academico: '2026-II',
    vigente: true
  };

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
      label: a.nivel ? `[Nivel ${a.nivel_orden || ''} · ${a.nivel}] ${a.nombre_asignatura}` : a.nombre_asignatura,
      value: a.asignatura_id
    }));
  }

  // ─────────────────── MATRÍCULA ───────────────────────────
  mostrarModalMatricula = false;
  cargandoMatricula = false;
  horarioMatriculaId: number | null = null;
  horarioMatriculaNombre = '';
  horarioMatriculaDiasGrupo = '';
  horarioMatriculaTitulacionId: number | null = null;
  horarioMatriculaCupoMaximo: number = CUPO_MAXIMO_DEFAULT;
  estudiantesMatriculados: any[] = [];
  estudianteAMatricular: string | null = null;
  guardandoMatricula = false;

  get estudiantesDisponiblesOptions(): { label: string; value: string; otraTitulacion: boolean; nombreTitulacion: string }[] {
    const yaMatriculadosIds = new Set(this.estudiantesMatriculados.map(e => String(e.estudiante_id)));
    return this.estudiantes
      .filter(e => !yaMatriculadosIds.has(String(e.estudiante_id)))
      .sort((a, b) => {
        const aCoincide = a.titulacion_id === this.horarioMatriculaTitulacionId ? 0 : 1;
        const bCoincide = b.titulacion_id === this.horarioMatriculaTitulacionId ? 0 : 1;
        return aCoincide - bCoincide;
      })
      .map(e => ({
        label: `${e.apellido} ${e.nombre} (${e.codigo_estudiante})${e.cedula ? ' · CI ' + e.cedula : ''}`,
        value: e.estudiante_id,
        otraTitulacion: e.titulacion_id !== this.horarioMatriculaTitulacionId,
        nombreTitulacion: e.nombre_titulacion || 'Otra titulación'
      }));
  }

  constructor(
    private horariosService: HorariosService,
    private asignaturasService: AsignaturasService,
    private estudiantesService: EstudiantesService,
    private parametrosService: ParametrosService,
    private notif: NotificacionService,
    private confirmacion: ConfirmationService
  ) { }

  ngOnInit(): void {
    this.cargarCatalogoParametros();
    this.cargarGrupos();
    this.cargarAsignaturas();
    this.cargarEstudiantes();
  }

  cargarCatalogoParametros(): void {
    this.parametrosService.obtenerCatalogo().subscribe({
      next: (cat) => {
        if (cat?.modalidades?.length) {
          this.modalidadOptions = cat.modalidades.map((m: string) => ({ label: m, value: m }));
        }
        if (cat?.config_general?.periodo_activo) {
          this.periodoActivoDefecto = cat.config_general.periodo_activo;
        }
      },
      error: () => { }
    });
  }

  private unificarGruposPorCodigo(filas: GrupoDocente[]): GrupoDocente[] {
    const ordenDias: Record<string, number> = {
      'Lunes': 1, 'Martes': 2, 'Miércoles': 3, 'Jueves': 4, 'Viernes': 5, 'Sábado': 6, 'Domingo': 7
    };
    const mapa = new Map<string, GrupoDocente>();

    for (const f of filas || []) {
      const clave = f.grupo_codigo || `H-${f.horario_id}`;
      const existente = mapa.get(clave);
      if (!existente) {
        const diasIniciales = f.dias_grupo
          ? f.dias_grupo.split(',').map(d => d.trim()).filter(Boolean)
          : [f.dia_semana];
        const diasUnicos = Array.from(new Set(diasIniciales)).sort((a, b) => (ordenDias[a] || 99) - (ordenDias[b] || 99));
        mapa.set(clave, {
          ...f,
          dias_lista: diasUnicos,
          dias_grupo: diasUnicos.join(', ')
        });
      } else {
        const lista = existente.dias_lista || [existente.dia_semana];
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

  cargarGrupos(): void {
    this.loading = true;
    this.error = null;

    this.horariosService.obtenerHorarios().subscribe({
      next: (data) => {
        this.grupos = this.unificarGruposPorCodigo(data);
        this.loading = false;
      },
      error: (err) => {
        console.error('Error al cargar grupos:', err);
        this.error = 'No se pudieron cargar tus grupos.';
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

  cargarEstudiantes(): void {
    this.estudiantesService.getEstudiantes().subscribe({
      next: (data) => (this.estudiantes = data),
      error: (err) => console.error('Error al cargar estudiantes:', err)
    });
  }

  get totalEstudiantes(): number {
    // Evita contar dos veces los bloques que pertenecen al mismo grupo_codigo
    const vistos = new Set<string>();
    let suma = 0;
    for (const g of this.grupos) {
      const clave = g.grupo_codigo || `H-${g.horario_id}`;
      if (vistos.has(clave)) continue;
      vistos.add(clave);
      suma += g.alumnos_matriculados || 0;
    }
    return suma;
  }

  // ─────────────────── Crear / Editar ──────────────────────

  abrirModalNuevo(): void {
    this.editandoId = null;
    this.diasSeleccionados = ['Lunes'];
    this.formGrupo = {
      asignatura_id: null,
      dia_semana: 'Lunes',
      hora_inicio: '',
      hora_fin: '',
      aula: '',
      modalidad: this.modalidadOptions[0]?.value || 'Presencial',
      periodo_academico: this.periodoActivoDefecto || '2026-II',
      vigente: true
    };
    this.mostrarModal = true;
  }

  abrirModalEditar(grupo: GrupoDocente): void {
    this.editandoId = grupo.horario_id;
    const dias = grupo.dias_lista && grupo.dias_lista.length > 0
      ? [...grupo.dias_lista]
      : (grupo.dias_grupo ? grupo.dias_grupo.split(',').map(d => d.trim()).filter(Boolean) : [grupo.dia_semana]);
    this.diasSeleccionados = dias.length > 0 ? dias : [grupo.dia_semana];
    this.formGrupo = {
      asignatura_id: grupo.asignatura_id,
      dia_semana: this.diasSeleccionados[0] || grupo.dia_semana,
      hora_inicio: grupo.hora_inicio ? String(grupo.hora_inicio).slice(0, 5) : '',
      hora_fin: grupo.hora_fin ? String(grupo.hora_fin).slice(0, 5) : '',
      aula: grupo.aula || '',
      modalidad: grupo.modalidad || 'Presencial',
      periodo_academico: grupo.periodo_academico || '2026-II',
      vigente: grupo.vigente !== false
    };
    this.mostrarModal = true;
  }

  cerrarModal(): void {
    this.mostrarModal = false;
    this.editandoId = null;
  }

  guardarGrupo(forzar: boolean = false): void {
    if (!this.formGrupo.asignatura_id || !this.formGrupo.hora_inicio || !this.formGrupo.hora_fin) {
      this.notif.advertencia('Selecciona la asignatura y completa la hora de inicio y fin.');
      return;
    }

    if (this.diasSeleccionados.length === 0) {
      this.notif.advertencia('Selecciona al menos un día de la semana.');
      return;
    }

    if (this.formGrupo.hora_fin <= this.formGrupo.hora_inicio) {
      this.notif.advertencia('La hora de fin debe ser posterior a la hora de inicio.');
      return;
    }

    const creandoNuevo = !this.editandoId;
    const payload = {
      ...this.formGrupo,
      dia_semana: this.diasSeleccionados[0] || 'Lunes',
      dias_semana: this.diasSeleccionados,
      forzar
    };
    const peticion = this.editandoId
      ?this.horariosService.actualizarHorario(this.editandoId, payload)
      : this.horariosService.crearHorario(payload);

    peticion.subscribe({
      next: (resp: any) => {
        this.notif.exito(this.editandoId ? 'Grupo actualizado correctamente.' : 'Grupo creado correctamente.');
        this.cerrarModal();

        const nuevoId = creandoNuevo ? resp?.horario?.horario_id : null;
        this.loading = true;
        this.horariosService.obtenerHorarios().subscribe({
          next: (data) => {
            this.grupos = this.unificarGruposPorCodigo(data);
            this.loading = false;
            const creado = nuevoId ? this.grupos.find((h: any) => h.horario_id === nuevoId) : null;
            if (creado) this.abrirModalMatricula(creado);
          },
          error: () => { this.error = 'No se pudieron recargar tus grupos.'; this.loading = false; }
        });
      },
      error: (err) => {
        // Al editar día/hora, algún alumno matriculado quedaría con cruce: permitir + confirmar
        if (err?.status === 409 && err?.error?.tipo === 'CRUCE_HORARIO_MATRICULADOS') {
          this.confirmacion.confirm({
            header: 'Cruce de horario en alumnos matriculados',
            message: `${err.error.error} ¿Quieres guardar el cambio de todas formas?`,
            icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Sí, guardar igual',
            rejectLabel: 'Cancelar',
            acceptButtonStyleClass: 'p-button-warning',
            rejectButtonStyleClass: 'p-button-text',
            accept: () => this.guardarGrupo(true)
          });
          return;
        }
        this.notif.error(err?.error?.error || 'No se pudo guardar el grupo.');
      }
    });
  }

  eliminarGrupo(grupo: GrupoDocente): void {
    const diasTexto = grupo.dias_grupo || grupo.dia_semana;
    this.confirmacion.confirm({
      header: 'Eliminar grupo',
      message: `¿Eliminar el grupo de "${grupo.nombre_asignatura}" (${diasTexto})? Esta acción no se puede deshacer.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => {
        this.horariosService.eliminarHorario(grupo.horario_id).subscribe({
          next: () => { this.notif.exito('Grupo eliminado.'); this.cargarGrupos(); },
          error: (err) => this.notif.error(err?.error?.error || 'No se pudo eliminar el grupo.')
        });
      }
    });
  }

  // ─────────────────── MATRÍCULA ───────────────────────────

  abrirModalMatricula(grupo: GrupoDocente): void {
    this.horarioMatriculaId = grupo.horario_id;
    const diasLabel = grupo.dias_grupo || grupo.dia_semana;
    this.horarioMatriculaNombre = `${grupo.nombre_asignatura} — ${diasLabel}`;
    this.horarioMatriculaDiasGrupo = diasLabel;
    this.horarioMatriculaTitulacionId = grupo.titulacion_id ?? null;
    this.horarioMatriculaCupoMaximo = grupo.cupo_maximo ?? CUPO_MAXIMO_DEFAULT;
    this.estudianteAMatricular = null;
    this.cargarMatriculados();
    this.mostrarModalMatricula = true;
  }

  /** true si el grupo ya alcanzó el cupo máximo de estudiantes. */
  grupoLleno(grupo: GrupoDocente): boolean {
    const cupo = grupo.cupo_maximo ?? CUPO_MAXIMO_DEFAULT;
    return (grupo.alumnos_matriculados || 0) >= cupo;
  }

  /** true si el modal de matrícula actualmente abierto está en cupo lleno. */
  get modalMatriculaLleno(): boolean {
    const cupo = this.horarioMatriculaCupoMaximo ?? CUPO_MAXIMO_DEFAULT;
    return this.estudiantesMatriculados.length >= cupo;
  }

  cargarMatriculados(): void {
    if (!this.horarioMatriculaId) return;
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
    if (!this.horarioMatriculaId || !this.estudianteAMatricular) {
      this.notif.advertencia('Selecciona un estudiante para matricular.');
      return;
    }

    if (this.modalMatriculaLleno) {
      this.notif.advertencia(`Este grupo ya alcanzó el cupo máximo de ${this.horarioMatriculaCupoMaximo} estudiantes.`);
      return;
    }

    const estudiante = this.estudiantes.find(e => e.estudiante_id === this.estudianteAMatricular);
    const cruzaTitulacion = this.horarioMatriculaTitulacionId && estudiante?.titulacion_id
      && estudiante.titulacion_id !== this.horarioMatriculaTitulacionId;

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
        this.cargarGrupos(); // refresca el contador de alumnos_matriculados en la tarjeta
      },
      error: (err) => {
        this.guardandoMatricula = false;

        // Cruce de horario a nivel de estudiante: patrón "permitir + confirmar",
        // igual que el cruce de titulación. Si confirma, se reenvía con forzar=true.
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

        console.error('Error al matricular:', err);
        this.notif.error(err?.error?.error || 'No se pudo matricular al estudiante.');
        this.guardandoMatricula = false;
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
            this.cargarGrupos();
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
