import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { CheckboxModule } from 'primeng/checkbox';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { CobrosService } from '../../../../services/cobros/cobros.service';
import { NotificacionService } from '../../../../services/notificacion/notificacion.service';

interface CuotaEditable {
  concepto: string;
  tipo: 'MATRICULA' | 'MENSUALIDAD' | 'OTRO';
  monto: number | null;
  fecha_vencimiento: string;
}

/** Fecha local YYYY-MM-DD (sin pasar por UTC, para no correr un día). */
function iso(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${dia}`;
}

/** Suma meses conservando el día; si el mes destino es más corto usa su último día (31 ene → 28 feb). */
function sumarMeses(base: string, meses: number): string {
  const [y, m, d] = base.split('-').map(Number);
  const destino = new Date(y, m - 1 + meses, 1);
  const ultimo = new Date(destino.getFullYear(), destino.getMonth() + 1, 0).getDate();
  destino.setDate(Math.min(d, ultimo));
  return iso(destino);
}

/** Ajusta una fecha YYYY-MM-DD a un día específico del mes (1..28). */
function ajustarDiaMes(base: string, dia: number): string {
  const [y, m] = base.split('-').map(Number);
  const diaSeguro = Math.max(1, Math.min(28, Number(dia) || 5));
  const ultimo = new Date(y, m, 0).getDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(Math.min(diaSeguro, ultimo)).padStart(2, '0')}`;
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

@Component({
  selector: 'app-plan-pagos-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, DialogModule, ButtonModule, SelectModule, InputNumberModule,
    InputTextModule, CheckboxModule, TableModule, TagModule],
  styles: [`
    .plan-body {
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding-top: 4px;
    }
    .plan-section {
      background: #fafafa;
      border: 1px solid #e6e6e6;
      border-radius: 10px;
      padding: 16px 18px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .plan-section-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
    }
    .plan-section-title {
      font-size: 0.88rem;
      font-weight: 700;
      color: var(--nova-black, #1a1a1a);
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0;
    }
    .plan-section-title i {
      color: var(--nova-gold, #b8860b);
    }
    .plan-field {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 0;
    }
    .plan-field label {
      font-size: 0.8rem;
      font-weight: 600;
      color: #4b5563;
      white-space: nowrap;
    }
    .plan-grid-nombre {
      display: grid;
      grid-template-columns: 2fr 1fr;
      gap: 16px;
    }
    .plan-grid-2 {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
    }
    .plan-grid-3 {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
    }
    .plan-chip-limite {
      font-size: 0.75rem;
      font-weight: 600;
      color: #9a5b00;
      background: #fff3cd;
      border: 1px solid #f5c26b;
      padding: 2px 10px;
      border-radius: 999px;
    }
    .plan-tit-banner {
      background: #fffbeb;
      border: 1px solid #fde68a;
      border-radius: 8px;
      padding: 10px 12px;
      font-size: 0.78rem;
      color: #78350f;
      display: flex;
      flex-wrap: wrap;
      gap: 10px 16px;
      align-items: center;
    }
    .plan-generar-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 2px 2px 0;
    }
    .plan-tabla-resumen {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 10px;
      padding: 10px 14px;
      background: #fafafa;
      border: 1px solid #e6e6e6;
      border-radius: 8px;
      font-size: 0.88rem;
    }
    ::ng-deep .plan-field .p-inputnumber,
    ::ng-deep .plan-field .p-inputnumber-input,
    ::ng-deep .plan-field .p-select {
      width: 100%;
    }
    @media (max-width: 680px) {
      .plan-grid-nombre,
      .plan-grid-2,
      .plan-grid-3 {
        grid-template-columns: 1fr;
      }
    }
  `],
  template: `
<p-dialog [visible]="visible" (visibleChange)="visibleChange.emit($event)" [modal]="true"
  [style]="{ width: '920px', maxWidth: '96vw' }" [draggable]="false" header="Nuevo plan de pagos" (onHide)="cerrar()">

  <div class="plan-body">
    <!-- Bloque 1: Estudiante y Titulación vinculada -->
    <div class="plan-section">
      <div class="plan-grid-2">
        <div class="plan-field">
          <label>Estudiante *</label>
          <p-select [options]="estudianteOptions" [(ngModel)]="estudianteId" optionLabel="label" optionValue="value"
            [filter]="true" filterBy="label" filterPlaceholder="Buscar por nombre, código o CI..." emptyFilterMessage="Sin resultados"
            placeholder="Selecciona un estudiante..." styleClass="tw-w-full" appendTo="body" (onChange)="alCambiarEstudiante()">
          </p-select>
        </div>

        <div class="plan-field">
          <label>Titulación del estudiante *</label>
          <p-select [options]="titulacionesEstudianteOptions" [(ngModel)]="titulacionId" optionLabel="label" optionValue="value"
            [disabled]="!estudianteId || titulacionesEstudianteOptions.length === 0"
            placeholder="Selecciona la titulación..." styleClass="tw-w-full" appendTo="body" (onChange)="alCambiarTitulacion()">
          </p-select>
          <small *ngIf="estudianteId && titulacionesEstudianteOptions.length > 1" class="tw-text-amber-700">
            Este estudiante cursa {{ titulacionesEstudianteOptions.length }} titulaciones. Elige para cuál generar el plan.
          </small>
        </div>
      </div>

      <div *ngIf="titulacionActual" class="plan-tit-banner">
        <span><i class="pi pi-graduation-cap tw-mr-1"></i><strong>{{ titulacionActual.nombre_titulacion }}</strong></span>
        <span>Duración máx.: <strong>{{ maxMesesPermitidos }} mes(es)</strong></span>
        <span *ngIf="titulacionActual.fecha_inicio || titulacionActual.fecha_fin">
          Vigencia: <strong>{{ titulacionActual.fecha_inicio || '—' }}</strong> → <strong>{{ titulacionActual.fecha_fin || 'Sin tope' }}</strong>
        </span>
        <span>Arancel base: <strong>Mat. \${{ (titulacionActual.valor_matricula || 0) | number:'1.2-2' }}</strong> · <strong>Mens. \${{ (titulacionActual.valor_mensualidad || 0) | number:'1.2-2' }}</strong></span>
      </div>

      <div class="plan-grid-nombre">
        <div class="plan-field">
          <label>Nombre del plan</label>
          <input pInputText [(ngModel)]="nombre" maxlength="120" placeholder="Ej. Plan Barismo (2026-II)" class="tw-w-full" />
        </div>

        <div class="plan-field">
          <label>Periodo académico</label>
          <p-select [options]="periodosOptions" [(ngModel)]="periodoAcademico" optionLabel="label" optionValue="value"
            placeholder="Selecciona periodo..." styleClass="tw-w-full" appendTo="body">
          </p-select>
        </div>
      </div>
    </div>

    <!-- Bloque 2: Matrícula -->
    <div class="plan-section">
      <div class="plan-section-header">
        <div class="tw-flex tw-items-center tw-gap-2">
          <p-checkbox [(ngModel)]="incluyeMatricula" [binary]="true" inputId="chkMat"></p-checkbox>
          <label for="chkMat" class="plan-section-title tw-cursor-pointer">Incluir matrícula inicial</label>
        </div>
        <small class="tw-text-gray-500" *ngIf="!incluyeMatricula">Desmarcado: el plan solo generará mensualidades.</small>
        <small class="tw-text-gray-500" *ngIf="incluyeMatricula">Valor precargado desde la titulación (editable si aplica beca o acuerdo).</small>
      </div>

      <div class="plan-grid-2" *ngIf="incluyeMatricula">
        <div class="plan-field">
          <label>Valor de matrícula ($)</label>
          <p-inputNumber [(ngModel)]="montoMatricula" mode="decimal" prefix="$ " placeholder="0.00"
            [min]="0.01" [max]="10000" [minFractionDigits]="2" [maxFractionDigits]="2"
            styleClass="tw-w-full" inputStyleClass="tw-w-full"></p-inputNumber>
        </div>
        <div class="plan-field">
          <label>Fecha de vencimiento</label>
          <input type="date" pInputText [(ngModel)]="fechaMatricula" [max]="fechaFinTitulacion || ''" class="tw-w-full" />
        </div>
      </div>
    </div>

    <!-- Bloque 3: Mensualidades -->
    <div class="plan-section">
      <div class="plan-section-header">
        <h4 class="plan-section-title"><i class="pi pi-calendar"></i> Mensualidades</h4>
        <div class="tw-flex tw-flex-wrap tw-gap-2">
          <span class="plan-chip-limite">Máx. {{ maxMesesPermitidos }} meses</span>
          <span *ngIf="fechaFinTitulacion" class="plan-chip-limite">Límite: {{ fechaFinTitulacion }}</span>
        </div>
      </div>

      <div class="plan-grid-3">
        <div class="plan-field">
          <label>N.º de cuotas (1 a {{ maxMesesPermitidos }})</label>
          <p-inputNumber [(ngModel)]="numMensualidades" [min]="1" [max]="maxMesesPermitidos"
            [useGrouping]="false" [maxFractionDigits]="0" placeholder="Ej. 6"
            styleClass="tw-w-full" inputStyleClass="tw-w-full"></p-inputNumber>
        </div>
        <div class="plan-field">
          <label>Valor mensual ($)</label>
          <p-inputNumber [(ngModel)]="montoMensualidad" mode="decimal" prefix="$ " placeholder="0.00"
            [min]="0.01" [max]="10000" [minFractionDigits]="2" [maxFractionDigits]="2"
            styleClass="tw-w-full" inputStyleClass="tw-w-full"></p-inputNumber>
        </div>
        <div class="plan-field">
          <label>1.ª fecha de vencimiento</label>
          <input type="date" pInputText [(ngModel)]="fechaPrimera" [max]="fechaFinTitulacion || ''" class="tw-w-full" />
        </div>
      </div>
    </div>

    <!-- Acción: Generar tabla de cuotas -->
    <div class="plan-generar-bar">
      <button pButton type="button" icon="pi pi-refresh" label="Generar / recalcular cuotas" severity="secondary" (click)="generar()"></button>
      <small class="tw-text-gray-500">Los valores se precargan por defecto desde la titulación; puedes ajustar manualmente montos o fechas antes de guardar.</small>
    </div>

    <!-- Tabla editable de cuotas generadas -->
    <div *ngIf="cuotas.length > 0">
      <p-table [value]="cuotas" styleClass="p-datatable-sm" [scrollable]="true" scrollHeight="260px">
        <ng-template pTemplate="header">
          <tr>
            <th style="width:3rem">#</th>
            <th>Concepto</th>
            <th style="width:10.5rem">Valor ($)</th>
            <th style="width:11.5rem">Vence</th>
            <th style="width:3rem"></th>
          </tr>
        </ng-template>
        <ng-template pTemplate="body" let-c let-i="rowIndex">
          <tr>
            <td>{{ i + 1 }}</td>
            <td><input pInputText [(ngModel)]="c.concepto" maxlength="120" class="tw-w-full" /></td>
            <td><p-inputNumber [(ngModel)]="c.monto" mode="decimal" prefix="$ " [minFractionDigits]="2" [maxFractionDigits]="2" [style]="{ width: '100%' }" inputStyleClass="tw-w-full"></p-inputNumber></td>
            <td><input type="date" pInputText [(ngModel)]="c.fecha_vencimiento" [max]="fechaFinTitulacion || ''" class="tw-w-full" /></td>
            <td><button pButton type="button" icon="pi pi-trash" class="p-button-text p-button-rounded p-button-danger p-button-sm" (click)="quitar(i)"></button></td>
          </tr>
        </ng-template>
      </p-table>
      <div class="plan-tabla-resumen">
        <span class="tw-text-gray-600">{{ cuotas.length }} cuota(s) generadas</span>
        <strong>Total del plan: \${{ total | number:'1.2-2' }}</strong>
      </div>
    </div>

    <small *ngIf="errorPlan" class="tw-text-red-600 tw-block">{{ errorPlan }}</small>
  </div>

  <ng-template pTemplate="footer">
    <button pButton type="button" label="Cancelar" icon="pi pi-times" class="p-button-text" (click)="cerrar()"></button>
    <button pButton type="button" label="Crear plan" icon="pi pi-check" [disabled]="guardando || !!errorPlan || cuotas.length === 0"
      [loading]="guardando" (click)="guardar()"></button>
  </ng-template>
</p-dialog>`
})
export class PlanPagosDialogComponent implements OnChanges {
  @Input() visible = false;
  @Input() estudianteOptions: { label: string; value: any }[] = [];
  @Input() estudiantes: any[] = [];
  @Input() titulaciones: any[] = [];
  @Input() estudianteInicial: any = null;
  @Input() periodosCatalogo: string[] = [];
  @Input() periodoActivo = '2026-II';
  @Input() diaLimitePagoDefault = 5;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() creado = new EventEmitter<void>();

  estudianteId: any = null;
  titulacionId: number | null = null;
  titulacionesEstudianteOptions: { label: string; value: number }[] = [];
  titulacionActual: any = null;
  fechaFinTitulacion: string | null = null;

  nombre = '';
  periodoAcademico = '2026-II';

  get periodosOptions(): { label: string; value: string }[] {
    const set = new Set<string>(this.periodosCatalogo.length ? this.periodosCatalogo : [this.periodoActivo]);
    if (this.periodoActivo) set.add(this.periodoActivo);
    return Array.from(set).sort().reverse().map(p => ({
      label: p === this.periodoActivo ? `${p} (Actual)` : p,
      value: p
    }));
  }

  incluyeMatricula = true;
  montoMatricula: number | null = null;
  fechaMatricula = '';
  numMensualidades: number | null = 12;
  maxMesesPermitidos = 12;
  montoMensualidad: number | null = null;
  fechaPrimera = '';
  cuotas: CuotaEditable[] = [];
  guardando = false;

  constructor(private cobros: CobrosService, private notif: NotificacionService) {}

  ngOnChanges(ch: SimpleChanges): void {
    if (ch['visible'] && this.visible) this.reiniciar();
  }

  private reiniciar(): void {
    const hoy = new Date();
    this.estudianteId = this.estudianteInicial ?? null;
    this.titulacionId = null;
    this.titulacionesEstudianteOptions = [];
    this.titulacionActual = null;
    this.fechaFinTitulacion = null;
    this.periodoAcademico = this.periodoActivo || '2026-II';
    this.nombre = `Plan ${this.periodoAcademico}`;
    this.incluyeMatricula = true;
    this.montoMatricula = null;
    this.fechaMatricula = iso(hoy);
    this.maxMesesPermitidos = 12;
    this.numMensualidades = 12;
    this.montoMensualidad = null;
    this.fechaPrimera = ajustarDiaMes(sumarMeses(iso(hoy), 1), this.diaLimitePagoDefault);
    this.cuotas = [];
    this.guardando = false;
    if (this.estudianteId) this.alCambiarEstudiante();
  }

  alCambiarEstudiante(): void {
    const e = this.estudiantes.find(x => String(x.estudiante_id) === String(this.estudianteId));
    this.cuotas = [];
    this.titulacionActual = null;
    this.fechaFinTitulacion = null;

    if (!e) {
      this.titulacionesEstudianteOptions = [];
      this.titulacionId = null;
      return;
    }

    const titsEst: any[] = Array.isArray(e.titulaciones) && e.titulaciones.length > 0
      ? e.titulaciones
      : (e.titulacion_id ? [{ titulacion_id: Number(e.titulacion_id), nombre_titulacion: e.nombre_titulacion }] : []);

    this.titulacionesEstudianteOptions = titsEst.map((t: any) => {
      const cat = this.titulaciones.find(x => Number(x.titulacion_id) === Number(t.titulacion_id));
      const nombreTit = cat?.nombre_titulacion || t.nombre_titulacion || `Titulación #${t.titulacion_id}`;
      const dur = cat?.duracion_meses || t.duracion_meses || 12;
      return {
        label: `${nombreTit} (${dur} meses)`,
        value: Number(t.titulacion_id)
      };
    });

    this.titulacionId = this.titulacionesEstudianteOptions[0]?.value ?? null;
    this.alCambiarTitulacion();
  }

  alCambiarTitulacion(): void {
    const hoyIso = iso(new Date());
    const t = this.titulacionId !== null
      ? this.titulaciones.find(x => Number(x.titulacion_id) === Number(this.titulacionId))
      : null;

    this.titulacionActual = t || null;
    this.cuotas = [];

    if (!t) {
      this.maxMesesPermitidos = 12;
      this.numMensualidades = 12;
      this.fechaFinTitulacion = null;
      return;
    }

    const dur = Number(t.duracion_meses);
    this.maxMesesPermitidos = (Number.isInteger(dur) && dur > 0) ? dur : 12;
    this.numMensualidades = this.maxMesesPermitidos;
    this.fechaFinTitulacion = t.fecha_fin ? String(t.fecha_fin).slice(0, 10) : null;
    this.nombre = `Plan ${t.nombre_titulacion} (${this.periodoAcademico})`;

    const matDef = Number(t.valor_matricula || 0);
    const menDef = Number(t.valor_mensualidad || 0);
    const inicioBase = t.fecha_inicio ? String(t.fecha_inicio).slice(0, 10) : hoyIso;

    this.incluyeMatricula = matDef > 0;
    this.montoMatricula = matDef > 0 ? matDef : null;
    this.fechaMatricula = (this.fechaFinTitulacion && inicioBase > this.fechaFinTitulacion)
      ? this.fechaFinTitulacion
      : inicioBase;

    this.montoMensualidad = menDef > 0 ? menDef : null;
    let primera = ajustarDiaMes(sumarMeses(inicioBase, 1), this.diaLimitePagoDefault);
    if (this.fechaFinTitulacion && primera > this.fechaFinTitulacion) {
      primera = inicioBase <= this.fechaFinTitulacion ? inicioBase : this.fechaFinTitulacion;
    }
    this.fechaPrimera = primera;

    // Si la titulación ya tiene aranceles configurados, genera las cuotas por defecto inmediatamente
    if (menDef > 0) {
      this.generar(true);
    }
  }

  generar(silencioso = false): void {
    const n = Number(this.numMensualidades);
    if (!Number.isInteger(n) || n < 1 || n > this.maxMesesPermitidos) {
      if (!silencioso) {
        this.notif.advertencia(`El número de mensualidades debe estar entre 1 y ${this.maxMesesPermitidos} meses según la duración de la titulación.`);
      }
      return;
    }
    if (!this.montoMensualidad || this.montoMensualidad <= 0) {
      if (!silencioso) this.notif.advertencia('Ingresa el valor de la mensualidad.');
      return;
    }
    if (this.incluyeMatricula && (!this.montoMatricula || this.montoMatricula <= 0)) {
      if (!silencioso) this.notif.advertencia('Ingresa el valor de la matrícula o desmarca la opción.');
      return;
    }
    if (!this.fechaPrimera || (this.incluyeMatricula && !this.fechaMatricula)) {
      if (!silencioso) this.notif.advertencia('Completa las fechas de vencimiento.');
      return;
    }

    const sufijoTit = this.titulacionActual?.nombre_titulacion
      ? ` · ${this.titulacionActual.nombre_titulacion}`
      : '';
    const lista: CuotaEditable[] = [];

    if (this.incluyeMatricula) {
      const fMat = (this.fechaFinTitulacion && this.fechaMatricula > this.fechaFinTitulacion)
        ? this.fechaFinTitulacion
        : this.fechaMatricula;
      lista.push({
        concepto: `Matrícula${sufijoTit}`.slice(0, 120),
        tipo: 'MATRICULA',
        monto: this.montoMatricula,
        fecha_vencimiento: fMat
      });
    }

    for (let i = 0; i < n; i++) {
      let fecha = sumarMeses(this.fechaPrimera, i);
      if (this.fechaFinTitulacion && fecha > this.fechaFinTitulacion) {
        fecha = this.fechaFinTitulacion;
      }
      const [y, m] = fecha.split('-').map(Number);
      lista.push({
        concepto: `Mensualidad ${i + 1} - ${MESES[m - 1]} ${y}${sufijoTit}`.slice(0, 120),
        tipo: 'MENSUALIDAD',
        monto: this.montoMensualidad,
        fecha_vencimiento: fecha
      });
    }
    this.cuotas = lista;
  }

  quitar(i: number): void {
    this.cuotas = this.cuotas.filter((_, idx) => idx !== i);
  }

  get total(): number {
    return Math.round(this.cuotas.reduce((a, c) => a + Math.round((Number(c.monto) || 0) * 100), 0)) / 100;
  }

  get errorPlan(): string | null {
    if (!this.estudianteId) return this.cuotas.length ? 'Selecciona un estudiante.' : null;
    if (this.titulacionesEstudianteOptions.length > 0 && !this.titulacionId) {
      return 'Selecciona la titulación correspondiente al plan.';
    }
    if (!this.nombre.trim()) return 'El plan necesita un nombre.';
    const vistos = new Set<string>();
    for (let i = 0; i < this.cuotas.length; i++) {
      const c = this.cuotas[i];
      const n = i + 1;
      const concepto = (c.concepto || '').trim();
      if (concepto.length < 3) return `Cuota ${n}: el concepto es muy corto.`;
      if (vistos.has(concepto.toLowerCase())) return `Cuota ${n}: el concepto "${concepto}" está repetido.`;
      vistos.add(concepto.toLowerCase());
      const m = Number(c.monto);
      if (!Number.isFinite(m) || m <= 0) return `Cuota ${n}: el valor debe ser mayor a 0.`;
      if (m > 10000) return `Cuota ${n}: el valor no puede superar $10.000.`;
      if (Math.round(m * 100) / 100 !== m) return `Cuota ${n}: máximo 2 decimales.`;
      if (!c.fecha_vencimiento) return `Cuota ${n}: falta la fecha.`;
      if (this.fechaFinTitulacion && c.fecha_vencimiento > this.fechaFinTitulacion) {
        return `Cuota ${n}: la fecha (${c.fecha_vencimiento}) supera la fecha límite de la titulación (${this.fechaFinTitulacion}).`;
      }
    }
    if (this.cuotas.filter(c => c.tipo === 'MATRICULA').length > 1) return 'Solo puede haber una matrícula.';
    const cuotasMensualidad = this.cuotas.filter(c => c.tipo !== 'MATRICULA');
    if (cuotasMensualidad.length > this.maxMesesPermitidos) {
      return `El plan tiene ${cuotasMensualidad.length} mensualidades, pero la titulación dura máximo ${this.maxMesesPermitidos} meses.`;
    }
    if (cuotasMensualidad.length > 1) {
      const fechasOrdenadas = cuotasMensualidad.map(c => c.fecha_vencimiento).filter(Boolean).sort();
      if (fechasOrdenadas.length > 1) {
        const fechaLimite = sumarMeses(fechasOrdenadas[0], this.maxMesesPermitidos);
        for (let i = 0; i < cuotasMensualidad.length; i++) {
          if (cuotasMensualidad[i].fecha_vencimiento > fechaLimite) {
            return `Mensualidad ${i + 1}: la fecha (${cuotasMensualidad[i].fecha_vencimiento}) supera el horizonte máximo de ${this.maxMesesPermitidos} meses desde la 1.ª mensualidad (${fechaLimite}).`;
          }
        }
      }
    }
    return null;
  }

  guardar(): void {
    if (this.guardando || this.errorPlan || !this.estudianteId) {
      if (!this.estudianteId) this.notif.advertencia('Selecciona un estudiante.');
      return;
    }
    this.guardando = true;
    this.cobros.crearPlan({
      estudiante_id: this.estudianteId,
      titulacion_id: this.titulacionId,
      nombre: this.nombre.trim(),
      periodo_academico: this.periodoAcademico,
      cuotas: this.cuotas.map(c => ({ concepto: c.concepto.trim(), tipo: c.tipo, monto: c.monto, fecha_vencimiento: c.fecha_vencimiento }))
    }).subscribe({
      next: (res) => {
        this.guardando = false;
        this.notif.exito(res?.message || 'Plan creado.');
        this.creado.emit();
        this.cerrar();
      },
      error: (err) => {
        this.guardando = false;
        this.notif.error(err?.error?.error || 'No se pudo crear el plan.');
      }
    });
  }

  cerrar(): void {
    this.visibleChange.emit(false);
  }
}
