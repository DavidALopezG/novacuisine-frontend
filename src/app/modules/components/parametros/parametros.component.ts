import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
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
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TooltipModule } from 'primeng/tooltip';

interface CategoriaMeta {
  codigo: string;
  titulo: string;
  descripcion: string;
  icono: string;
  usaOrdenNivel?: boolean;
}

@Component({
  selector: 'app-parametros',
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
    ToggleSwitchModule,
    ConfirmDialogModule,
    TooltipModule,
  ],
  providers: [ConfirmationService],
  templateUrl: './parametros.component.html'
})
export class ParametrosComponent implements OnInit {
  loading = true;
  parametros: any[] = [];

  vistaActiva: 'catalogos' | 'correo' | 'reglas' = 'catalogos';
  categoriaActiva = 'MODALIDAD';

  categorias: CategoriaMeta[] = [
    {
      codigo: 'MODALIDAD',
      titulo: 'Modalidades de Clase',
      descripcion: 'Opciones disponibles al crear horarios y grupos (ej. Presencial, Intensivo, Virtual, Híbrida).',
      icono: 'pi pi-desktop'
    },
    {
      codigo: 'NIVEL_ACADEMICO',
      titulo: 'Niveles Académicos (Prelación)',
      descripcion: 'Niveles secuenciales del pensum. El número de orden define qué nivel debe aprobarse antes de pasar al siguiente.',
      icono: 'pi pi-sitemap',
      usaOrdenNivel: true
    },
    {
      codigo: 'TIPO_TITULACION',
      titulo: 'Tipos de Programa',
      descripcion: 'Clasificación de programas académicos (ej. Titulación, Certificación, Diplomado).',
      icono: 'pi pi-graduation-cap'
    },
    {
      codigo: 'METODO_PAGO',
      titulo: 'Métodos de Pago',
      descripcion: 'Medios de pago habilitados en el módulo de Gestión de Cobros.',
      icono: 'pi pi-wallet'
    },
    {
      codigo: 'PERIODO_ACADEMICO',
      titulo: 'Periodos Académicos',
      descripcion: 'Ciclos o semestres habilitados para la planificación de horarios.',
      icono: 'pi pi-calendar'
    },
    {
      codigo: 'UNIDAD_MEDIDA',
      titulo: 'Unidades de Medida',
      descripcion: 'Unidades para el costeo de insumos en el Recetario Maestro.',
      icono: 'pi pi-box'
    }
  ];

  // Modal crear/editar parámetro de catálogo
  mostrarModal = false;
  editandoId: number | null = null;
  guardandoParametro = false;
  formParametro = {
    categoria: 'MODALIDAD',
    valor: '',
    descripcion: '',
    orden: 1,
    activo: true
  };

  // Reglas generales (CONFIG_GENERAL)
  cupoMaximoHorario = 6;
  periodoActivoDefecto = '2026-II';
  maxTitulacionesEstudiante = 3;
  diaLimitePagoDefault = 5;
  notificarMoraAuto = true;
  guardandoReglas = false;

  // Configuración SMTP
  smtpForm = {
    SMTP_HOST: '',
    SMTP_PORT: '587',
    SMTP_SECURE: false,
    SMTP_USER: '',
    SMTP_PASS: '',
    SMTP_PASS_CONFIGURADO: false,
    MAIL_FROM: '',
    MAIL_MODE: 'auto',
    modo_efectivo: 'simulado'
  };
  modoCorreoOptions = [
    { label: 'Automático (usa SMTP si hay servidor configurado)', value: 'auto' },
    { label: 'Forzar SMTP Real', value: 'smtp' },
    { label: 'Modo Simulado (solo demostración)', value: 'simulado' }
  ];
  guardandoSmtp = false;
  emailPrueba = '';
  enviandoPrueba = false;

  constructor(
    private parametrosService: ParametrosService,
    private notif: NotificacionService,
    private confirmacion: ConfirmationService
  ) {}

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.loading = true;
    this.parametrosService.listarParametrosAdmin().subscribe({
      next: (res) => {
        this.parametros = res.parametros || [];
        if (res.smtp) {
          this.smtpForm = {
            SMTP_HOST: res.smtp.SMTP_HOST || '',
            SMTP_PORT: res.smtp.SMTP_PORT || '587',
            SMTP_SECURE: Boolean(res.smtp.SMTP_SECURE),
            SMTP_USER: res.smtp.SMTP_USER || '',
            SMTP_PASS: '',
            SMTP_PASS_CONFIGURADO: Boolean(res.smtp.SMTP_PASS_CONFIGURADO),
            MAIL_FROM: res.smtp.MAIL_FROM || '',
            MAIL_MODE: res.smtp.MAIL_MODE || 'auto',
            modo_efectivo: res.smtp.modo_efectivo || 'simulado'
          };
        }
        this.sincronizarReglasGenerales();
        this.loading = false;
      },
      error: (err) => {
        console.error('Error al cargar parámetros:', err);
        this.notif.error('No se pudieron cargar los parámetros del sistema.');
        this.loading = false;
      }
    });
  }

  private sincronizarReglasGenerales(): void {
    const cupo = this.parametros.find(p => p.categoria === 'CONFIG_GENERAL' && p.codigo === 'CUPO_MAXIMO_HORARIO');
    const per = this.parametros.find(p => p.categoria === 'CONFIG_GENERAL' && p.codigo === 'PERIODO_ACTIVO');
    const mora = this.parametros.find(p => p.categoria === 'CONFIG_GENERAL' && p.codigo === 'NOTIFICAR_MORA_AUTO');
    const maxTit = this.parametros.find(p => p.categoria === 'CONFIG_GENERAL' && p.codigo === 'MAX_TITULACIONES_ESTUDIANTE');
    const diaLim = this.parametros.find(p => p.categoria === 'CONFIG_GENERAL' && p.codigo === 'DIA_LIMITE_PAGO_DEFAULT');

    if (cupo) this.cupoMaximoHorario = Number(cupo.valor) || 6;
    if (per) this.periodoActivoDefecto = per.valor || '2026-II';
    if (mora) this.notificarMoraAuto = String(mora.valor).toLowerCase() === 'true';
    if (maxTit) this.maxTitulacionesEstudiante = Number(maxTit.valor) || 3;
    if (diaLim) this.diaLimitePagoDefault = Number(diaLim.valor) || 5;
  }

  get metaCategoriaActiva(): CategoriaMeta {
    return this.categorias.find(c => c.codigo === this.categoriaActiva) || this.categorias[0];
  }

  get parametrosFiltrados(): any[] {
    return this.parametros
      .filter(p => p.categoria === this.categoriaActiva)
      .sort((a, b) => (a.orden || 1) - (b.orden || 1) || a.parametro_id - b.parametro_id);
  }

  get periodosDisponiblesOptions(): { label: string; value: string }[] {
    const lista = this.parametros
      .filter(p => p.categoria === 'PERIODO_ACADEMICO' && p.activo)
      .map(p => ({ label: p.valor, value: p.valor }));
    return lista.length > 0 ? lista : [{ label: '2026-II', value: '2026-II' }];
  }

  abrirModalNuevo(): void {
    this.editandoId = null;
    const maxOrden = this.parametrosFiltrados.reduce((acc, p) => Math.max(acc, Number(p.orden) || 0), 0);
    this.formParametro = {
      categoria: this.categoriaActiva,
      valor: '',
      descripcion: '',
      orden: maxOrden + 1,
      activo: true
    };
    this.mostrarModal = true;
  }

  abrirModalEditar(p: any): void {
    this.editandoId = p.parametro_id;
    this.formParametro = {
      categoria: p.categoria,
      valor: p.valor,
      descripcion: p.descripcion || '',
      orden: p.orden || 1,
      activo: p.activo !== false
    };
    this.mostrarModal = true;
  }

  guardarParametro(): void {
    if (this.guardandoParametro) return;
    const valor = (this.formParametro.valor || '').trim();
    if (!valor) {
      this.notif.advertencia('Ingresa el nombre o valor del parámetro.');
      return;
    }

    this.guardandoParametro = true;
    const peticion = this.editandoId
      ? this.parametrosService.actualizarParametro(this.editandoId, {
          valor,
          descripcion: this.formParametro.descripcion,
          orden: this.formParametro.orden,
          activo: this.formParametro.activo
        })
      : this.parametrosService.crearParametro({
          categoria: this.categoriaActiva,
          valor,
          descripcion: this.formParametro.descripcion,
          orden: this.formParametro.orden,
          activo: this.formParametro.activo
        });

    peticion.subscribe({
      next: (res) => {
        this.guardandoParametro = false;
        this.mostrarModal = false;
        this.notif.exito(res?.message || 'Parámetro guardado.');
        this.cargarDatos();
      },
      error: (err) => {
        this.guardandoParametro = false;
        this.notif.error(err?.error?.error || 'No se pudo guardar el parámetro.');
      }
    });
  }

  toggleActivoParametro(p: any): void {
    this.parametrosService.actualizarParametro(p.parametro_id, { activo: !p.activo }).subscribe({
      next: () => {
        p.activo = !p.activo;
        this.notif.exito(`Parámetro "${p.valor}" ${p.activo ? 'activado' : 'desactivado'}.`);
      },
      error: (err) => this.notif.error(err?.error?.error || 'No se pudo cambiar el estado.')
    });
  }

  eliminarParametro(p: any): void {
    this.confirmacion.confirm({
      header: 'Eliminar parámetro',
      message: `¿Eliminar "${p.valor}" de ${this.metaCategoriaActiva.titulo}?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => {
        this.parametrosService.eliminarParametro(p.parametro_id).subscribe({
          next: () => {
            this.notif.exito('Parámetro eliminado.');
            this.cargarDatos();
          },
          error: (err) => this.notif.error(err?.error?.error || 'No se pudo eliminar el parámetro.')
        });
      }
    });
  }

  guardarReglasGenerales(): void {
    if (this.guardandoReglas) return;
    const cupoRow = this.parametros.find(p => p.categoria === 'CONFIG_GENERAL' && p.codigo === 'CUPO_MAXIMO_HORARIO');
    const perRow = this.parametros.find(p => p.categoria === 'CONFIG_GENERAL' && p.codigo === 'PERIODO_ACTIVO');
    const maxTitRow = this.parametros.find(p => p.categoria === 'CONFIG_GENERAL' && p.codigo === 'MAX_TITULACIONES_ESTUDIANTE');
    const diaLimRow = this.parametros.find(p => p.categoria === 'CONFIG_GENERAL' && p.codigo === 'DIA_LIMITE_PAGO_DEFAULT');

    const llamadas: any[] = [];
    if (cupoRow) llamadas.push(this.parametrosService.actualizarParametro(cupoRow.parametro_id, { valor: String(this.cupoMaximoHorario) }));
    if (perRow) llamadas.push(this.parametrosService.actualizarParametro(perRow.parametro_id, { valor: this.periodoActivoDefecto }));
    if (maxTitRow) llamadas.push(this.parametrosService.actualizarParametro(maxTitRow.parametro_id, { valor: String(this.maxTitulacionesEstudiante) }));
    if (diaLimRow) llamadas.push(this.parametrosService.actualizarParametro(diaLimRow.parametro_id, { valor: String(this.diaLimitePagoDefault) }));

    if (llamadas.length === 0) return;
    this.guardandoReglas = true;

    forkJoin(llamadas).subscribe({
      next: () => {
        this.guardandoReglas = false;
        this.notif.exito('Reglas generales del sistema actualizadas.');
        this.cargarDatos();
      },
      error: (err) => {
        this.guardandoReglas = false;
        this.notif.error(err?.error?.error || 'Error al actualizar las reglas generales.');
      }
    });
  }

  guardarConfiguracionCorreo(): void {
    if (this.guardandoSmtp) return;
    this.guardandoSmtp = true;

    this.parametrosService.guardarConfigSmtp({
      ...this.smtpForm,
      NOTIFICAR_MORA_AUTO: this.notificarMoraAuto
    }).subscribe({
      next: (res) => {
        this.guardandoSmtp = false;
        this.smtpForm.modo_efectivo = res.modo_efectivo || this.smtpForm.modo_efectivo;
        if (this.smtpForm.SMTP_PASS) {
          this.smtpForm.SMTP_PASS_CONFIGURADO = true;
          this.smtpForm.SMTP_PASS = '';
        }
        this.notif.exito(res?.message || 'Configuración de correo guardada.');
      },
      error: (err) => {
        this.guardandoSmtp = false;
        this.notif.error(err?.error?.error || 'No se pudo guardar la configuración de correo.');
      }
    });
  }

  probarCorreo(): void {
    if (!this.emailPrueba || this.enviandoPrueba) {
      this.notif.advertencia('Ingresa un correo electrónico destinatario para enviar la prueba.');
      return;
    }
    this.enviandoPrueba = true;
    this.parametrosService.probarEnvioCorreo(this.emailPrueba).subscribe({
      next: (res) => {
        this.enviandoPrueba = false;
        this.notif.exito(res?.message || 'Prueba de correo enviada.');
      },
      error: (err) => {
        this.enviandoPrueba = false;
        this.notif.error(err?.error?.error || 'Error al enviar el correo de prueba.');
      }
    });
  }
}
