import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CobrosService } from '../../../../services/cobros/cobros.service';
import { EstudiantesService } from '../../../../services/estudiantes/estudiantes.service';
import { NotificacionService } from '../../../../services/notificacion/notificacion.service';
import { SpinnerComponent } from '../../../../shared/spinner/spinner.component';
import { TitulacionesService } from '../../../../services/titulaciones/titulaciones.service';
import { ParametrosService } from '../../../../services/parametros/parametros.service';
import { APP_CONFIG } from '../../../../config/app.config.env';
import { PlanPagosDialogComponent } from '../plan-pagos-dialog/plan-pagos-dialog.component';
import { EstadoCuentaDialogComponent } from '../estado-cuenta-dialog/estado-cuenta-dialog.component';
import { ConfigMoraDialogComponent } from '../config-mora-dialog/config-mora-dialog.component';

// Módulos PrimeNG
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { ToolbarModule } from 'primeng/toolbar';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
import { MessageModule } from 'primeng/message';
import { TooltipModule } from 'primeng/tooltip';

interface Obligacion {
  nombre?: string;
  apellido?: string;
  codigo_estudiante?: string;
  obligacion_id: number;
  estudiante_id: number;
  fecha_vencimiento: Date;
  monto_total: number;
  monto_pagado: number;
  concepto?: string | null;
  titulacion_id?: number | null;
  nombre_titulacion?: string | null;
  numero_cuota?: number | null;
  plan_nombre?: string | null;
  plan_total_cuotas?: number;
  monto_base?: number;
  recargo_acumulado?: number;
  estado: string;
  periodo_academico?: string | null;
  fecha_pago: Date | null;
  comprobante_ruta?: string | null;
  comprobante_monto_declarado?: number | null;
  comprobante_estado?: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO' | null;
  comprobante_fecha_subida?: Date | null;
  comprobante_observacion?: string | null;
}

@Component({
  selector: 'app-cobros-gestion',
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
    InputNumberModule,
    SelectModule,
    MessageModule,
    TooltipModule,
    ConfirmDialogModule,
    PlanPagosDialogComponent,
    EstadoCuentaDialogComponent,
    ConfigMoraDialogComponent
  ],
  providers: [ConfirmationService],
  templateUrl: './cobros-gestion.component.html',
  styleUrl: './cobros-gestion.component.css'
})
export class CobrosGestionComponent implements OnInit {
  obligaciones: Obligacion[] = [];
  estudiantes: any[] = [];
  
  filtroTexto = '';
  filtroEstado = '';
  filtroPeriodo = '';
  periodoActivo = '2026-II';
  periodosCatalogo: string[] = ['2026-I', '2026-II', '2027-I'];
  loading = true;
  error: string | null = null;
  deudaCritica = false;
  deudaOtrosPeriodos: {
    obligaciones_pendientes: number;
    estudiantes: number;
    saldo_pendiente: number | string;
    periodos: string[];
  } | null = null;

  // Opciones para desplegables
  estadoOptions = [
    { label: 'Todos los estados', value: '' },
    { label: 'Pendiente', value: 'PENDIENTE' },
    { label: 'Parcial', value: 'PARCIAL' },
    { label: 'Pagado', value: 'PAGADO' },
    { label: 'Vencido', value: 'VENCIDO' }
  ];

  get periodoFiltroOptions(): { label: string; value: string }[] {
    const set = new Set<string>(this.periodosCatalogo);
    if (this.periodoActivo) set.add(this.periodoActivo);
    for (const o of this.obligaciones) {
      if (o.periodo_academico) set.add(o.periodo_academico);
    }
    return [
      ...Array.from(set).sort().reverse().map(p => ({
        label: p === this.periodoActivo ? `Periodo ${p} (Actual)` : `Periodo ${p}`,
        value: p
      })),
      { label: 'Todos los periodos (Histórico)', value: '' }
    ];
  }

  get periodoSelectorOptions(): { label: string; value: string }[] {
    const set = new Set<string>(this.periodosCatalogo);
    if (this.periodoActivo) set.add(this.periodoActivo);
    return Array.from(set).sort().reverse().map(p => ({
      label: p === this.periodoActivo ? `${p} (Actual)` : p,
      value: p
    }));
  }

  estudianteOptions: { label: string; value: number }[] = [];
  titulaciones: any[] = [];
  diaLimitePagoDefault = 5;
  resumen: any = null;

  // Nuevos diálogos (plan de pagos, estado de cuenta, configuración de mora)
  mostrarPlan = false;
  mostrarEstadoCuenta = false;
  mostrarConfigMora = false;
  estudianteEstadoCuenta: number | string | null = null;
  estudiantePlanInicial: number | string | null = null;
  notificandoMasivo = false;

  // Visibilidad de modales
  mostrarModalPago = false;
  mostrarModalObligacion = false;
  mostrarModalImportar = false;

  obligacionSeleccionada: Obligacion | null = null;
  montoPago = 0;
  procesandoPago = false;

  get saldoSeleccionado(): number {
    const o = this.obligacionSeleccionada;
    return o ? Math.round((Number(o.monto_total) - Number(o.monto_pagado)) * 100) / 100 : 0;
  }

  get errorMontoPago(): string | null {
    const m = Number(this.montoPago);
    if (this.montoPago === null || this.montoPago === undefined || !Number.isFinite(m) || m <= 0) {
      return 'Ingresa un monto mayor a 0.';
    }
    if (m > this.saldoSeleccionado) {
      return `El monto excede el saldo pendiente ($${this.saldoSeleccionado.toFixed(2)}).`;
    }
    return null;
  }

  creandoObligacion = false;
  metodoPagoSeleccionado = 'EFECTIVO';
  metodoPagoOptions = [
    { label: 'Efectivo', value: 'EFECTIVO' },
    { label: 'Transferencia Bancaria', value: 'TRANSFERENCIA' },
    { label: 'Deuna / Pago Móvil', value: 'DEUNA' },
    { label: 'Otro', value: 'OTRO' }
  ];

  nuevaObligacion = {
    estudiante_id: 0 as any,
    titulacion_id: null as number | null,
    concepto: '',
    monto_total: 0,
    fecha_vencimiento: '',
    periodo_academico: '2026-II'
  };

  get titulacionesEstudianteCobroUnico(): { label: string; value: number }[] {
    const est = this.estudiantes.find(x => String(x.estudiante_id) === String(this.nuevaObligacion.estudiante_id));
    if (!est) return [];
    const lista = Array.isArray(est.titulaciones) && est.titulaciones.length > 0
      ? est.titulaciones
      : (est.titulacion_id ? [{ titulacion_id: Number(est.titulacion_id), nombre_titulacion: est.nombre_titulacion }] : []);
    return lista.map((t: any) => ({
      label: t.nombre_titulacion || `Titulación #${t.titulacion_id}`,
      value: Number(t.titulacion_id)
    }));
  }

  alCambiarEstudianteCobroUnico(): void {
    const opts = this.titulacionesEstudianteCobroUnico;
    this.nuevaObligacion.titulacion_id = opts[0]?.value ?? null;
  }

  // Importación Excel
  archivoSeleccionado: File | null = null;
  periodoImportacion = '2026-II';
  importando = false;
  resumenImportacion: { message: string; total_filas: number; insertadas: any[]; errores: any[] } | null = null;

  // Modal rechazo de comprobante (reemplaza window.prompt)
  mostrarModalRechazo = false;
  obligacionRechazo: Obligacion | null = null;
  observacionRechazo = '';
  procesandoRechazo = false;

  constructor(
    private cobrosService: CobrosService,
    private estudiantesService: EstudiantesService,
    private titulacionesService: TitulacionesService,
    private parametrosService: ParametrosService,
    private notif: NotificacionService,
    private confirmacion: ConfirmationService
  ) {}

  ngOnInit(): void {
    this.cargarEstudiantes();
    this.titulacionesService.obtenerTitulaciones().subscribe({
      next: (t) => (this.titulaciones = t),
      error: () => {}
    });
    this.parametrosService.obtenerCatalogo().subscribe({
      next: (cat: any) => {
        if (cat?.metodos_pago?.length) {
          this.metodoPagoOptions = cat.metodos_pago.map((m: string) => ({ label: m, value: m }));
        }
        if (cat?.periodos_academicos?.length) {
          this.periodosCatalogo = cat.periodos_academicos;
        }
        const activo = cat?.config_general?.periodo_activo || cat?.config?.periodo_activo;
        if (activo) {
          this.periodoActivo = activo;
        }
        const diaLim = Number(cat?.config_general?.dia_limite_pago_default);
        if (Number.isInteger(diaLim) && diaLim >= 1 && diaLim <= 28) {
          this.diaLimitePagoDefault = diaLim;
        }
        this.filtroPeriodo = this.periodoActivo;
        this.nuevaObligacion.periodo_academico = this.periodoActivo;
        this.periodoImportacion = this.periodoActivo;
        this.cargarObligaciones();
        this.cargarResumen();
      },
      error: () => {
        this.filtroPeriodo = this.periodoActivo;
        this.cargarObligaciones();
        this.cargarResumen();
      }
    });
  }

  alCambiarPeriodo(): void {
    this.cargarObligaciones();
    this.cargarResumen();
  }

  verTodosLosPeriodos(): void {
    this.filtroPeriodo = '';
    this.alCambiarPeriodo();
  }

  cargarResumen(): void {
    this.cobrosService.obtenerResumen(this.filtroPeriodo || undefined).subscribe({
      next: (r) => {
        this.resumen = r?.resumen ?? null;
        this.deudaOtrosPeriodos = r?.deudaOtrosPeriodos ?? null;
      },
      error: () => {
        this.resumen = null;
        this.deudaOtrosPeriodos = null;
      }
    });
  }

  /** Refresca tabla e indicadores tras cualquier cambio hecho desde los diálogos. */
  refrescarTodo(): void {
    this.cargarObligaciones();
    this.cargarResumen();
    this.cargarEstudiantes();
  }

  abrirPlan(estudianteId: number | string | null = null): void {
    this.estudiantePlanInicial = estudianteId;
    this.mostrarPlan = true;
  }

  abrirEstadoCuenta(o: Obligacion): void {
    this.estudianteEstadoCuenta = o.estudiante_id;
    this.mostrarEstadoCuenta = true;
  }

  enviarCorreo(o: Obligacion, forzar = false): void {
    this.cobrosService.enviarRecordatorio(o.estudiante_id, forzar).subscribe({
      next: (res) => this.notif.exito(res?.message || 'Recordatorio enviado.'),
      error: (err) => {
        if (err?.error?.tipo === 'RECIENTE') {
          this.confirmacion.confirm({
            header: 'Reenviar recordatorio',
            message: `${err.error.error} ¿Deseas enviarlo nuevamente de todos modos?`,
            icon: 'pi pi-envelope',
            acceptLabel: 'Reenviar',
            rejectLabel: 'Cancelar',
            accept: () => this.enviarCorreo(o, true)
          });
          return;
        }
        this.notif.error(err?.error?.error || 'No se pudo enviar el correo.');
      }
    });
  }

  notificarMorosos(): void {
    if (this.notificandoMasivo) return;
    this.confirmacion.confirm({
      header: 'Notificar estudiantes con mora',
      message: 'Se enviará un recordatorio por correo a todos los estudiantes con cuotas vencidas (máximo uno cada 24 h por estudiante). ¿Deseas continuar?',
      icon: 'pi pi-envelope',
      acceptLabel: 'Enviar recordatorios',
      rejectLabel: 'Cancelar',
      accept: () => {
        this.notificandoMasivo = true;
        this.cobrosService.enviarRecordatorioMasivo().subscribe({
          next: (r) => {
            this.notificandoMasivo = false;
            const enviados = (r.enviados || 0) + (r.simulados || 0);
            this.notif.exito(
              `Correos: ${enviados}${r.simulados ? ' (simulados)' : ''} enviados · ${r.omitidos_recientes} ya avisados hoy · ${r.sin_email} sin correo · ${r.errores} con error.`
            );
          },
          error: (err) => {
            this.notificandoMasivo = false;
            this.notif.error(err?.error?.error || 'No se pudo completar el envío masivo.');
          }
        });
      }
    });
  }

  cargarObligaciones(): void {
    this.loading = true;
    this.error = null;
    this.cobrosService.obtenerObligaciones(this.filtroPeriodo || undefined).subscribe({
      next: (data: Obligacion[]) => {
        this.obligaciones = data;
        this.loading = false;
        this.verificarDeudaCritica();
      },
      error: (err) => {
        console.error('Error al cargar obligaciones:', err);
        this.error = 'No se pudieron cargar los cobros u obligaciones.';
        this.loading = false;
      }
    });
  }

  cargarEstudiantes(): void {
    this.estudiantesService.getEstudiantes().subscribe({
      next: (data: any[]) => {
        this.estudiantes = data;
        this.estudianteOptions = data.map(e => ({
          label: `${e.apellido} ${e.nombre} (${e.codigo_estudiante || 'Sin Cód.'})${e.cedula ? ' · CI ' + e.cedula : ''}`,
          value: e.estudiante_id
        }));
      },
      error: (err: any) => console.error('Error al cargar estudiantes:', err)
    });
  }

  verificarDeudaCritica(): void {
    const conteoVencidasPorEstudiante: { [id: number]: number } = {};
    for (const o of this.obligaciones) {
      if (this.esVencida(o)) {
        conteoVencidasPorEstudiante[o.estudiante_id] = (conteoVencidasPorEstudiante[o.estudiante_id] || 0) + 1;
      }
    }
    this.deudaCritica = Object.values(conteoVencidasPorEstudiante).some(cant => cant >= 3);
  }

  esVencida(o: Obligacion): boolean {
    // El servidor ya calcula el estado real con la misma regla de Reportes: se usa si viene en la respuesta
    const real = (o as any).estado_real as string | undefined;
    if (real) return real === 'VENCIDO';
    if (o.estado?.toUpperCase() === 'PAGADO') return false;
    const venc = new Date(o.fecha_vencimiento);
    const hoy = new Date();
    venc.setHours(0, 0, 0, 0);
    hoy.setHours(0, 0, 0, 0);
    return venc < hoy;
  }

  get obligacionesFiltradas(): Obligacion[] {
    return this.obligaciones.filter(o => {
      const matchTexto = !this.filtroTexto || 
        `${o.nombre} ${o.apellido} ${o.codigo_estudiante}`.toLowerCase().includes(this.filtroTexto.toLowerCase());
      
      let matchEstado = true;
      if (this.filtroEstado) {
        if (this.filtroEstado === 'VENCIDO') {
          matchEstado = this.esVencida(o);
        } else {
          matchEstado = o.estado?.toUpperCase() === this.filtroEstado;
        }
      }
      return matchTexto && matchEstado;
    });
  }

  estadoSeverity(estado: string, o: Obligacion): 'success' | 'warn' | 'danger' | 'secondary' | 'info' {
    if (this.esVencida(o)) return 'danger';
    switch (estado?.toUpperCase()) {
      case 'PAGADO': return 'success';
      case 'PARCIAL': return 'warn';
      case 'PENDIENTE': return 'info';
      default: return 'secondary';
    }
  }

  // --- Modales ---
  abrirModalPago(o: Obligacion): void {
    this.obligacionSeleccionada = o;
    // El API devuelve NUMERIC como texto ("100.10"): restar directo arrastra ruido binario
    // (0.30 - 0.10 = 0.19999999999999998) y la validación de 2 decimales rechazaba el pago sugerido.
    this.montoPago = Math.round((Number(o.monto_total) - Number(o.monto_pagado)) * 100) / 100;
    this.metodoPagoSeleccionado = 'EFECTIVO';
    this.mostrarModalPago = true;
  }
confirmarPago(): void {
  if (!this.obligacionSeleccionada || this.procesandoPago) return;

  const saldo = Math.round((this.obligacionSeleccionada.monto_total - this.obligacionSeleccionada.monto_pagado) * 100) / 100;
  const monto = Number(this.montoPago);

  if (!Number.isFinite(monto) || monto <= 0) {
    this.notif.advertencia('Ingresa un monto válido mayor a 0.');
    return;
  }
  if (Math.round(monto * 100) / 100 !== monto) {
    this.notif.advertencia('El monto admite máximo 2 decimales.');
    return;
  }
  if (monto > saldo) {
    this.notif.advertencia(`El monto ($${monto.toFixed(2)}) excede el saldo pendiente ($${saldo.toFixed(2)}).`);
    return;
  }

  const pagoData = {
    obligacion_id: this.obligacionSeleccionada.obligacion_id,
    monto_pago: monto,
    metodo_pago: this.metodoPagoSeleccionado
  };

  this.procesandoPago = true;
  this.cobrosService.registrarPago(pagoData).subscribe({
    next: () => {
      this.procesandoPago = false;
      this.notif.exito('Pago registrado correctamente.');
      this.cerrarModal();
      this.refrescarTodo();
    },
    error: (err) => {
      this.procesandoPago = false;
      console.error('Error al registrar pago:', err);
      this.notif.error(err?.error?.error || 'Error al registrar el pago.');
    }
  });
}
  abrirModalNuevaObligacion(): void {
    this.nuevaObligacion = {
      estudiante_id: 0,
      titulacion_id: null,
      concepto: '',
      monto_total: 0,
      fecha_vencimiento: '',
      periodo_academico: this.filtroPeriodo || this.periodoActivo
    };
    this.mostrarModalObligacion = true;
  }

  crearObligacion(): void {
    if (this.creandoObligacion) return;

    if (!this.nuevaObligacion.estudiante_id || !this.nuevaObligacion.monto_total || !this.nuevaObligacion.fecha_vencimiento) {
      this.notif.advertencia('Completa todos los campos obligatorios.');
      return;
    }
    if (this.nuevaObligacion.monto_total <= 0) {
      this.notif.advertencia('El monto debe ser mayor a 0.');
      return;
    }
    if (Math.round(this.nuevaObligacion.monto_total * 100) / 100 !== this.nuevaObligacion.monto_total) {
      this.notif.advertencia('El monto admite máximo 2 decimales.');
      return;
    }
    if (this.nuevaObligacion.monto_total > 10000) {
      this.notif.advertencia('El monto de una obligación no puede superar $10.000. Verifica el valor ingresado.');
      return;
    }
    // Fecha LOCAL (toISOString da la fecha en UTC: después de las 19:00 en Ecuador ya es "mañana")
    const d = new Date();
    const hoy = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (this.nuevaObligacion.fecha_vencimiento < hoy) {
      this.notif.advertencia('La fecha de vencimiento no puede ser anterior a hoy.');
      return;
    }

    const est = this.estudiantes.find(x => String(x.estudiante_id) === String(this.nuevaObligacion.estudiante_id));
    const titIdRef = this.nuevaObligacion.titulacion_id || est?.titulacion_id;
    const tit = titIdRef ? this.titulaciones.find(x => Number(x.titulacion_id) === Number(titIdRef)) : null;
    if (tit?.fecha_fin && this.nuevaObligacion.fecha_vencimiento > String(tit.fecha_fin).slice(0, 10)) {
      this.notif.advertencia(`La fecha de vencimiento supera la fecha fin de "${tit.nombre_titulacion}" (${String(tit.fecha_fin).slice(0, 10)}).`);
      return;
    }
    const maxMeses = (tit && Number(tit.duracion_meses) > 0) ? Number(tit.duracion_meses) : 12;
    const fechaMax = new Date(d.getFullYear(), d.getMonth() + maxMeses, d.getDate());
    const limiteStr = `${fechaMax.getFullYear()}-${String(fechaMax.getMonth() + 1).padStart(2, '0')}-${String(fechaMax.getDate()).padStart(2, '0')}`;
    if (!tit?.fecha_fin && this.nuevaObligacion.fecha_vencimiento > limiteStr) {
      this.notif.advertencia(`La fecha de vencimiento supera la duración de la titulación del estudiante (${maxMeses} meses, máximo hasta ${limiteStr}).`);
      return;
    }

    this.creandoObligacion = true;
    this.cobrosService.crearObligacion(this.nuevaObligacion).subscribe({
      next: () => {
        this.creandoObligacion = false;
        this.notif.exito('Obligación creada correctamente');
        this.cerrarModal();
        this.refrescarTodo();
      },
      error: (err) => {
        this.creandoObligacion = false;
        console.error('Error al crear obligación:', err);
        this.notif.error(err?.error?.error || 'Error al crear la obligación.');
      }
    });
  }

  abrirModalImportar(): void {
    this.archivoSeleccionado = null;
    this.resumenImportacion = null;
    this.periodoImportacion = this.filtroPeriodo || this.periodoActivo;
    this.mostrarModalImportar = true;
  }

  onArchivoSeleccionado(event: any): void {
    const file = event.target.files[0];
    if (file) this.archivoSeleccionado = file;
  }

  importarExcel(): void {
    if (!this.archivoSeleccionado) {
      this.notif.advertencia('Selecciona un archivo Excel primero.');
      return;
    }
    this.importando = true;
    this.cobrosService.importarObligacionesExcel(this.archivoSeleccionado, this.periodoImportacion).subscribe({
      next: (res) => {
        this.importando = false;
        this.resumenImportacion = res;
        this.notif.exito('Importación procesada');
        this.refrescarTodo();
      },
      error: (err) => {
        this.importando = false;
        console.error('Error al importar Excel:', err);
        this.notif.error(err?.error?.error || 'Error al procesar el archivo Excel.');
      }
    });
  }

  cerrarModal(): void {
    this.mostrarModalPago = false;
    this.mostrarModalObligacion = false;
    this.mostrarModalImportar = false;
    this.obligacionSeleccionada = null;
  }

  // ── Comprobantes de pago subidos por el estudiante ─────────

  /** URL autenticada del comprobante (se abre vía Blob con Bearer token en verComprobante). */
  urlComprobante(o: Obligacion): string {
    if (!o.comprobante_ruta) return '';
    return `${APP_CONFIG.apiUrl}/cobros/obligaciones/${o.obligacion_id}/comprobante`;
  }

  verComprobante(o: Obligacion): void {
    this.cobrosService.obtenerArchivoComprobante(o.obligacion_id).subscribe({
      next: (blob) => {
        const objectUrl = URL.createObjectURL(blob);
        window.open(objectUrl, '_blank', 'noopener');
        setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
      },
      error: (err) => {
        console.error('Error al abrir comprobante:', err);
        this.notif.error('No se pudo abrir el comprobante de pago.');
      }
    });
  }

  aprobarComprobante(o: Obligacion): void {
    const monto = Number(o.comprobante_monto_declarado || 0).toFixed(2);
    this.confirmacion.confirm({
      header: 'Aprobar comprobante de pago',
      message: `¿Confirmas aprobar el comprobante de ${o.apellido || ''} ${o.nombre || ''} y aplicar un pago de $${monto} a la obligación #${o.obligacion_id}?`,
      icon: 'pi pi-check-circle',
      acceptLabel: 'Aprobar y aplicar pago',
      rejectLabel: 'Cancelar',
      accept: () => {
        this.cobrosService.aprobarComprobante(o.obligacion_id).subscribe({
          next: (res) => {
            this.notif.exito(res?.message || 'Comprobante aprobado y pago aplicado.');
            this.refrescarTodo();
          },
          error: (err) => {
            console.error('Error al aprobar comprobante:', err);
            this.notif.error(err?.error?.error || 'No se pudo aprobar el comprobante.');
          }
        });
      }
    });
  }

  rechazarComprobante(o: Obligacion): void {
    this.obligacionRechazo = o;
    this.observacionRechazo = '';
    this.mostrarModalRechazo = true;
  }

  confirmarRechazoComprobante(): void {
    if (!this.obligacionRechazo || this.procesandoRechazo) return;
    this.procesandoRechazo = true;
    const obs = this.observacionRechazo.trim() || undefined;
    this.cobrosService.rechazarComprobante(this.obligacionRechazo.obligacion_id, obs).subscribe({
      next: () => {
        this.procesandoRechazo = false;
        this.mostrarModalRechazo = false;
        this.obligacionRechazo = null;
        this.notif.exito('Comprobante rechazado.');
        this.refrescarTodo();
      },
      error: (err) => {
        this.procesandoRechazo = false;
        console.error('Error al rechazar comprobante:', err);
        this.notif.error(err?.error?.error || 'No se pudo rechazar el comprobante.');
      }
    });
  }
}