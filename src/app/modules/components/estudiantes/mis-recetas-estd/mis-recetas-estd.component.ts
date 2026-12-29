import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RecetasService } from '../../../../services/recetas/recetas.service';
import { ParametrosService } from '../../../../services/parametros/parametros.service';
import { NotificacionService } from '../../../../services/notificacion/notificacion.service';
import { SpinnerComponent } from '../../../../shared/spinner/spinner.component';
import { APP_CONFIG } from '../../../../config/app.config.env';

import { CardModule } from 'primeng/card';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { ToolbarModule } from 'primeng/toolbar';
import { MessageModule } from 'primeng/message';
import { DividerModule } from 'primeng/divider';
import { SelectModule } from 'primeng/select';

interface RecetaAsignada {
  receta_id: number;
  nombre: string;
  porciones: number;
  tiempo_prep_min: number;
  nombre_asignatura: string | null;
  numero_version: string | null;
  estado_version: string | null;
  costo_unitario: number | null;
  precio_venta_sugerido: number | null;
  fecha_acceso: string;
  periodo_academico?: string | null;
  imagen_ruta?: string | null;
}

@Component({
  selector: 'app-mis-recetas-estd',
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
    MessageModule,
    DividerModule,
    SelectModule,
  ],
  templateUrl: './mis-recetas-estd.component.html',
  styleUrl: './mis-recetas-estd.component.css'
})
export class MisRecetasEstdComponent implements OnInit {

  recetas: RecetaAsignada[] = [];
  periodoActivo = '2026-II';
  periodosCatalogo: string[] = ['2026-I', '2026-II', '2027-I'];
  filtroPeriodo = '';
  loading = true;
  error: string | null = null;

  // Detalle completo de la receta seleccionada
  mostrarModalDetalle = false;
  cargandoDetalle = false;
  imprimiendo = false;
  recetaDetalle: any = null;

  constructor(
    private recetasService: RecetasService,
    private parametrosService: ParametrosService,
    private notif: NotificacionService
  ) { }

  ngOnInit(): void {
    this.parametrosService.obtenerCatalogo().subscribe({
      next: (cat: any) => {
        if (cat?.periodos_academicos?.length) {
          this.periodosCatalogo = cat.periodos_academicos;
        }
        const activo = cat?.config_general?.periodo_activo || cat?.config?.periodo_activo;
        if (activo) {
          this.periodoActivo = activo;
        }
        this.filtroPeriodo = this.periodoActivo;
        this.cargarMisRecetas();
      },
      error: () => {
        this.filtroPeriodo = this.periodoActivo;
        this.cargarMisRecetas();
      }
    });
  }

  get periodoFiltroOptions(): { label: string; value: string }[] {
    const set = new Set<string>(this.periodosCatalogo);
    if (this.periodoActivo) set.add(this.periodoActivo);
    for (const r of this.recetas) {
      if (r.periodo_academico) set.add(r.periodo_academico);
    }
    return [
      ...Array.from(set).sort().reverse().map(p => ({
        label: p === this.periodoActivo ? `Periodo ${p} (Actual)` : `Periodo ${p}`,
        value: p
      })),
      { label: 'Todos los periodos', value: '' }
    ];
  }

  get recetasFiltradas(): RecetaAsignada[] {
    if (!this.filtroPeriodo) return this.recetas;
    return this.recetas.filter(r => (r.periodo_academico || this.periodoActivo) === this.filtroPeriodo);
  }

  verTodosLosPeriodos(): void {
    this.filtroPeriodo = '';
  }

  urlImagen(ruta: string | null | undefined): string {
    if (!ruta) return '';
    const raiz = APP_CONFIG.apiUrl.replace(/\/api\/?$/, '');
    return `${raiz}${ruta}`;
  }

  cargarMisRecetas(): void {
    this.loading = true;
    this.error = null;

    this.recetasService.misRecetas().subscribe({
      next: (data: RecetaAsignada[]) => {
        this.recetas = data;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error al cargar mis recetas:', err);
        this.error = 'No se pudieron cargar tus recetas asignadas.';
        this.loading = false;
      }
    });
  }

  verRecetaCompleta(receta: RecetaAsignada): void {
    this.cargandoDetalle = true;
    this.mostrarModalDetalle = true;
    this.recetaDetalle = null;

    this.recetasService.obtenerRecetaPorId(receta.receta_id).subscribe({
      next: (detalle) => {
        this.recetaDetalle = detalle;
        this.cargandoDetalle = false;
      },
      error: (err) => {
        console.error('Error al obtener el detalle de la receta:', err);
        this.notif.error('No se pudo cargar el detalle de la receta.');
        this.cargandoDetalle = false;
        this.mostrarModalDetalle = false;
      }
    });
  }

  cerrarModalDetalle(): void {
    this.mostrarModalDetalle = false;
    this.recetaDetalle = null;
  }

  imprimirReceta(): void {
    if (!this.recetaDetalle?.receta?.receta_id) return;
    this.imprimiendo = true;
    this.recetasService.exportarPdf(this.recetaDetalle.receta.receta_id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `receta-${this.recetaDetalle.receta.nombre}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
        this.imprimiendo = false;
      },
      error: () => {
        this.notif.error('No se pudo generar el PDF de la receta.');
        this.imprimiendo = false;
      }
    });
  }
}
