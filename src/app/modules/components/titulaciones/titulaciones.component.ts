import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { TitulacionesService } from '../../../services/titulaciones/titulaciones.service';
import { AsignaturasService } from '../../../services/asignaturas/asignaturas.service';
import { ParametrosService } from '../../../services/parametros/parametros.service';
import { NotificacionService } from '../../../services/notificacion/notificacion.service';
import { SpinnerComponent } from '../../../shared/spinner/spinner.component';

import { ConfirmationService } from 'primeng/api';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { ToolbarModule } from 'primeng/toolbar';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
import { CheckboxModule } from 'primeng/checkbox';
import { MessageModule } from 'primeng/message';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TooltipModule } from 'primeng/tooltip';

interface AsignaturaBorrador {
  nombre_asignatura: string;
  nivel: string;
  nivel_orden: number;
  es_electiva: boolean;
}

@Component({
  selector: 'app-titulaciones',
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
    InputNumberModule,
    SelectModule,
    CheckboxModule,
    MessageModule,
    ConfirmDialogModule,
    TooltipModule,
  ],
  providers: [ConfirmationService],
  templateUrl: './titulaciones.component.html',
  styleUrl: './titulaciones.component.css'
})
export class TitulacionesComponent implements OnInit {

  titulaciones: any[] = [];
  asignaturas: any[] = [];
  titulacionActiva: any | null = null;

  loading = true;
  error: string | null = null;

  // Catálogos dinámicos desde Parámetros del Sistema
  tiposDisponibles: string[] = ['Titulación', 'Certificación'];
  nivelesCatalogo: { codigo: string; valor: string; orden: number; descripcion?: string }[] = [
    { codigo: 'NIVEL_1', valor: 'Iniciación', orden: 1 },
    { codigo: 'NIVEL_2', valor: 'Profesionalización', orden: 2 },
    { codigo: 'NIVEL_3', valor: 'Especialización', orden: 3 }
  ];

  // Modal Titulación (+ asignaturas iniciales al crear)
  mostrarModalTitulacion = false;
  modoEdicionTitulacion = false;
  guardandoTitulacion = false;
  titulacionSeleccionadaId: number | null = null;
  nombreTitulacion = '';
  tipoTitulacion = 'Titulación';
  duracionMeses: number | null = 12;
  fechaInicio = '';
  fechaFin = '';
  valorMatricula: number | null = 0;
  valorMensualidad: number | null = 0;

  // Borrador de asignaturas al crear una nueva titulación
  borradorAsignaturas: AsignaturaBorrador[] = [];
  nuevaMateriaBorrador = {
    nombre_asignatura: '',
    nivel: 'Iniciación',
    es_electiva: false
  };

  // Modal Crear / Editar Asignatura individual dentro de la titulación activa
  mostrarModalAsignatura = false;
  modoEdicionAsignatura = false;
  guardandoAsignatura = false;
  asignaturaSeleccionadaId: number | null = null;
  formAsignatura = {
    nombre_asignatura: '',
    titulacion_id: null as number | null,
    nivel: 'Iniciación',
    es_electiva: false,
    prerrequisito_id: null as number | null
  };

  constructor(
    private titulacionesService: TitulacionesService,
    private asignaturasService: AsignaturasService,
    private parametrosService: ParametrosService,
    private notif: NotificacionService,
    private confirmacion: ConfirmationService
  ) {}

  ngOnInit(): void {
    this.cargarTodo();
  }

  get tipoOptions(): { label: string; value: string }[] {
    return this.tiposDisponibles.map(t => ({ label: t, value: t }));
  }

  get nivelOptions(): { label: string; value: string }[] {
    return this.nivelesCatalogo.map(n => ({
      label: `Nivel ${n.orden} — ${n.valor}`,
      value: n.valor
    }));
  }

  cargarTodo(): void {
    this.loading = true;
    this.error = null;

    this.parametrosService.obtenerCatalogo().subscribe({
      next: (cat) => {
        if (cat?.tipos_titulacion?.length) this.tiposDisponibles = cat.tipos_titulacion;
        if (cat?.niveles_academicos?.length) this.nivelesCatalogo = cat.niveles_academicos;
      },
      error: () => {}
    });

    forkJoin({
      titulaciones: this.titulacionesService.obtenerTitulaciones(),
      asignaturas: this.asignaturasService.obtenerAsignaturas()
    }).subscribe({
      next: ({ titulaciones, asignaturas }) => {
        this.titulaciones = titulaciones || [];
        this.asignaturas = asignaturas || [];

        if (this.titulacionActiva) {
          this.titulacionActiva = this.titulaciones.find(
            t => t.titulacion_id === this.titulacionActiva.titulacion_id
          ) || this.titulaciones[0] || null;
        } else if (this.titulaciones.length > 0) {
          this.titulacionActiva = this.titulaciones[0];
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Error al cargar titulaciones y malla:', err);
        this.error = 'No se pudo cargar la información de titulaciones y asignaturas.';
        this.loading = false;
      }
    });
  }

  seleccionarTitulacion(t: any): void {
    this.titulacionActiva = t;
  }

  contarAsignaturasDeTitulacion(titulacionId: number): number {
    return this.asignaturas.filter(a => Number(a.titulacion_id) === Number(titulacionId)).length;
  }

  asignaturasPorNivelDeTitulacionActiva(nivelValor: string): any[] {
    if (!this.titulacionActiva) return [];
    return this.asignaturas.filter(
      a => Number(a.titulacion_id) === Number(this.titulacionActiva.titulacion_id) && a.nivel === nivelValor
    );
  }

  get nivelesConAsignaturasActiva(): {
    orden: number;
    valor: string;
    asignaturas: any[];
  }[] {
    if (!this.titulacionActiva) return [];
    const nivelesBase = this.nivelesCatalogo.map(n => ({
      orden: Number(n.orden) || 1,
      valor: n.valor,
      asignaturas: this.asignaturasPorNivelDeTitulacionActiva(n.valor)
    }));

    // Incluir cualquier asignatura cuyo nivel histórico no esté en el catálogo actual
    const valoresConocidos = new Set(this.nivelesCatalogo.map(n => n.valor));
    const extras = this.asignaturas.filter(
      a => Number(a.titulacion_id) === Number(this.titulacionActiva.titulacion_id) && !valoresConocidos.has(a.nivel)
    );
    if (extras.length > 0) {
      nivelesBase.push({
        orden: nivelesBase.length + 1,
        valor: 'Otros niveles',
        asignaturas: extras
      });
    }
    return nivelesBase;
  }

  /** Opciones de asignaturas de niveles inferiores dentro de la misma titulación para elegir como prerrequisito. */
  get prerrequisitosDisponiblesOptions(): { label: string; value: number | null }[] {
    const titId = this.formAsignatura.titulacion_id;
    if (!titId) return [{ label: 'Ninguno (solo prelación por nivel)', value: null }];

    const nivelObj = this.nivelesCatalogo.find(n => n.valor === this.formAsignatura.nivel);
    const ordenActual = Number(nivelObj?.orden) || 1;

    const candidatas = this.asignaturas.filter(a => {
      if (Number(a.titulacion_id) !== Number(titId)) return false;
      if (this.asignaturaSeleccionadaId && Number(a.asignatura_id) === Number(this.asignaturaSeleccionadaId)) return false;
      const ordA = Number(a.nivel_orden) || 1;
      return ordA < ordenActual;
    });

    return [
      { label: 'Ninguno adicional (aplica prelación general del nivel)', value: null },
      ...candidatas.map(c => ({
        label: `[Nivel ${c.nivel_orden} - ${c.nivel}] ${c.nombre_asignatura}`,
        value: c.asignatura_id
      }))
    ];
  }

  // ═════════════════════════════════════════════════════════════
  // GESTIÓN DE TITULACIONES (+ MALLA INICIAL)
  // ═════════════════════════════════════════════════════════════

  private sumarMesesISO(fechaIso: string, meses: number): string {
    if (!fechaIso || !Number.isInteger(meses) || meses < 1) return '';
    const [y, m, d] = fechaIso.split('-').map(Number);
    const destino = new Date(y, m - 1 + meses, 1);
    const ultimo = new Date(destino.getFullYear(), destino.getMonth() + 1, 0).getDate();
    destino.setDate(Math.min(d, ultimo));
    const mm = String(destino.getMonth() + 1).padStart(2, '0');
    const dd = String(destino.getDate()).padStart(2, '0');
    return `${destino.getFullYear()}-${mm}-${dd}`;
  }

  alCambiarInicioODuracion(): void {
    const d = Number(this.duracionMeses);
    if (this.fechaInicio && Number.isInteger(d) && d >= 1 && d <= 120) {
      this.fechaFin = this.sumarMesesISO(this.fechaInicio, d);
    }
  }

  get costoTotalEstimadoModal(): number {
    const mat = Number(this.valorMatricula) || 0;
    const men = Number(this.valorMensualidad) || 0;
    const mes = Number(this.duracionMeses) || 0;
    return Math.round((mat + men * mes) * 100) / 100;
  }

  costoTotalPrograma(t: any): number {
    if (!t) return 0;
    const mat = Number(t.valor_matricula) || 0;
    const men = Number(t.valor_mensualidad) || 0;
    const mes = Number(t.duracion_meses) || 0;
    return Math.round((mat + men * mes) * 100) / 100;
  }

  abrirModalNuevaTitulacion(): void {
    const hoy = new Date();
    const hoyIso = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
    this.modoEdicionTitulacion = false;
    this.titulacionSeleccionadaId = null;
    this.nombreTitulacion = '';
    this.tipoTitulacion = this.tiposDisponibles[0] || 'Titulación';
    this.duracionMeses = 12;
    this.fechaInicio = hoyIso;
    this.fechaFin = this.sumarMesesISO(hoyIso, 12);
    this.valorMatricula = 0;
    this.valorMensualidad = 0;
    this.borradorAsignaturas = [];
    this.nuevaMateriaBorrador = {
      nombre_asignatura: '',
      nivel: this.nivelesCatalogo[0]?.valor || 'Iniciación',
      es_electiva: false
    };
    this.mostrarModalTitulacion = true;
  }

  editarTitulacion(titulacion: any): void {
    this.modoEdicionTitulacion = true;
    this.titulacionSeleccionadaId = titulacion.titulacion_id;
    this.nombreTitulacion = titulacion.nombre_titulacion;
    this.tipoTitulacion = titulacion.tipo || 'Titulación';
    this.duracionMeses = titulacion.duracion_meses;
    this.fechaInicio = titulacion.fecha_inicio ? String(titulacion.fecha_inicio).slice(0, 10) : '';
    this.fechaFin = titulacion.fecha_fin ? String(titulacion.fecha_fin).slice(0, 10) : '';
    this.valorMatricula = titulacion.valor_matricula !== null && titulacion.valor_matricula !== undefined ? Number(titulacion.valor_matricula) : 0;
    this.valorMensualidad = titulacion.valor_mensualidad !== null && titulacion.valor_mensualidad !== undefined ? Number(titulacion.valor_mensualidad) : 0;
    this.borradorAsignaturas = [];
    this.mostrarModalTitulacion = true;
  }

  agregarMateriaAlBorrador(): void {
    const nombre = (this.nuevaMateriaBorrador.nombre_asignatura || '').trim();
    if (nombre.length < 3) {
      this.notif.advertencia('El nombre de la asignatura debe tener al menos 3 caracteres.');
      return;
    }
    if (this.borradorAsignaturas.some(b => b.nombre_asignatura.toLowerCase() === nombre.toLowerCase())) {
      this.notif.advertencia('Ya agregaste una asignatura con ese nombre a la lista.');
      return;
    }
    const niv = this.nivelesCatalogo.find(n => n.valor === this.nuevaMateriaBorrador.nivel);
    this.borradorAsignaturas.push({
      nombre_asignatura: nombre,
      nivel: this.nuevaMateriaBorrador.nivel,
      nivel_orden: Number(niv?.orden) || 1,
      es_electiva: this.nuevaMateriaBorrador.es_electiva
    });
    this.borradorAsignaturas.sort((a, b) => a.nivel_orden - b.nivel_orden);
    this.nuevaMateriaBorrador.nombre_asignatura = '';
    this.nuevaMateriaBorrador.es_electiva = false;
  }

  quitarMateriaDelBorrador(idx: number): void {
    this.borradorAsignaturas.splice(idx, 1);
  }

  guardarTitulacion(): void {
    if (this.guardandoTitulacion) return;
    const nombre = this.nombreTitulacion.trim();
    if (nombre.length < 3 || nombre.length > 120) {
      this.notif.advertencia('El nombre de la titulación debe tener entre 3 y 120 caracteres.');
      return;
    }
    if (this.duracionMeses === null || this.duracionMeses === undefined) {
      this.notif.advertencia('Indica la duración en meses del programa (se usa para controlar los plazos de cobro).');
      return;
    }
    const d = Number(this.duracionMeses);
    if (!Number.isInteger(d) || d < 1 || d > 120) {
      this.notif.advertencia('La duración debe ser un número entero entre 1 y 120 meses.');
      return;
    }

    if (this.fechaInicio && this.fechaFin && this.fechaFin < this.fechaInicio) {
      this.notif.advertencia('La fecha de fin no puede ser anterior a la fecha de inicio.');
      return;
    }

    if (!this.modoEdicionTitulacion && this.borradorAsignaturas.length === 0) {
      this.notif.advertencia('Agrega al menos una asignatura de Nivel 1 a la malla curricular de la nueva titulación.');
      return;
    }

    this.guardandoTitulacion = true;
    const payload: any = {
      nombre_titulacion: nombre,
      tipo: this.tipoTitulacion,
      duracion_meses: d,
      fecha_inicio: this.fechaInicio || null,
      fecha_fin: this.fechaFin || null,
      valor_matricula: Number(this.valorMatricula) || 0,
      valor_mensualidad: Number(this.valorMensualidad) || 0
    };
    if (!this.modoEdicionTitulacion) {
      payload.asignaturas = this.borradorAsignaturas;
    }

    const accion = this.modoEdicionTitulacion && this.titulacionSeleccionadaId
      ? this.titulacionesService.actualizarTitulacion(this.titulacionSeleccionadaId, payload)
      : this.titulacionesService.crearTitulacion(payload);

    accion.subscribe({
      next: (res) => {
        this.guardandoTitulacion = false;
        this.notif.exito(res?.message || (this.modoEdicionTitulacion ? 'Titulación actualizada.' : 'Titulación y malla creadas.'));
        if (res?.titulacion) {
          this.titulacionActiva = res.titulacion;
        }
        this.mostrarModalTitulacion = false;
        this.cargarTodo();
      },
      error: (err) => {
        this.guardandoTitulacion = false;
        this.notif.error(err?.error?.error || 'No se pudo guardar la titulación.');
      }
    });
  }

  eliminarTitulacion(titulacion: any): void {
    this.confirmacion.confirm({
      header: 'Eliminar titulación',
      message: `¿Eliminar la titulación "${titulacion.nombre_titulacion}"? Solo se permite si no tiene estudiantes ni asignaturas vinculadas.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => {
        this.titulacionesService.eliminarTitulacion(titulacion.titulacion_id).subscribe({
          next: () => {
            this.notif.exito('Titulación eliminada.');
            if (this.titulacionActiva?.titulacion_id === titulacion.titulacion_id) {
              this.titulacionActiva = null;
            }
            this.cargarTodo();
          },
          error: (err) => this.notif.error(err?.error?.error || 'No se pudo eliminar la titulación.')
        });
      }
    });
  }

  // ═════════════════════════════════════════════════════════════
  // GESTIÓN DE ASIGNATURAS POR NIVEL DENTRO DE LA TITULACIÓN
  // ═════════════════════════════════════════════════════════════

  abrirModalNuevaAsignatura(nivelPreseleccionado?: string): void {
    if (!this.titulacionActiva) {
      this.notif.advertencia('Primero selecciona una titulación.');
      return;
    }
    this.modoEdicionAsignatura = false;
    this.asignaturaSeleccionadaId = null;
    this.formAsignatura = {
      nombre_asignatura: '',
      titulacion_id: this.titulacionActiva.titulacion_id,
      nivel: nivelPreseleccionado || this.nivelesCatalogo[0]?.valor || 'Iniciación',
      es_electiva: false,
      prerrequisito_id: null
    };
    this.mostrarModalAsignatura = true;
  }

  editarAsignatura(a: any): void {
    this.modoEdicionAsignatura = true;
    this.asignaturaSeleccionadaId = a.asignatura_id;
    this.formAsignatura = {
      nombre_asignatura: a.nombre_asignatura,
      titulacion_id: a.titulacion_id,
      nivel: a.nivel,
      es_electiva: !!a.es_electiva,
      prerrequisito_id: a.prerrequisito_id || null
    };
    this.mostrarModalAsignatura = true;
  }

  guardarAsignatura(): void {
    if (this.guardandoAsignatura) return;
    const nombre = (this.formAsignatura.nombre_asignatura || '').trim();
    if (nombre.length < 3 || nombre.length > 120) {
      this.notif.advertencia('El nombre de la asignatura debe tener entre 3 y 120 caracteres.');
      return;
    }
    if (!this.formAsignatura.nivel) {
      this.notif.advertencia('Selecciona el nivel del pensum.');
      return;
    }
    if (!this.formAsignatura.titulacion_id) {
      this.notif.advertencia('Selecciona la titulación.');
      return;
    }

    this.guardandoAsignatura = true;
    const payload = {
      ...this.formAsignatura,
      nombre_asignatura: nombre
    };

    const accion = this.modoEdicionAsignatura && this.asignaturaSeleccionadaId
      ? this.asignaturasService.actualizarAsignatura(this.asignaturaSeleccionadaId, payload)
      : this.asignaturasService.crearAsignatura(payload);

    accion.subscribe({
      next: () => {
        this.guardandoAsignatura = false;
        this.mostrarModalAsignatura = false;
        this.notif.exito(this.modoEdicionAsignatura ? 'Asignatura actualizada.' : 'Asignatura agregada al nivel.');
        this.cargarTodo();
      },
      error: (err) => {
        this.guardandoAsignatura = false;
        this.notif.error(err?.error?.error || 'No se pudo guardar la asignatura.');
      }
    });
  }

  eliminarAsignatura(a: any): void {
    this.confirmacion.confirm({
      header: 'Eliminar asignatura',
      message: `¿Eliminar la asignatura "${a.nombre_asignatura}" del nivel ${a.nivel}?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => {
        this.asignaturasService.eliminarAsignatura(a.asignatura_id).subscribe({
          next: () => {
            this.notif.exito('Asignatura eliminada.');
            this.cargarTodo();
          },
          error: (err) => this.notif.error(err?.error?.error || 'No se pudo eliminar la asignatura.')
        });
      }
    });
  }
}
