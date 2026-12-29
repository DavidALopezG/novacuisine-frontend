import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RecetasService } from '../../../../services/recetas/recetas.service';
import { AsignaturasService } from '../../../../services/asignaturas/asignaturas.service';
import { InsumosService } from '../../../../services/insumos/insumos.service';
import { EstudiantesService } from '../../../../services/estudiantes/estudiantes.service';
import { ParametrosService } from '../../../../services/parametros/parametros.service';
import { NotificacionService } from '../../../../services/notificacion/notificacion.service';
import { SpinnerComponent } from '../../../../shared/spinner/spinner.component';
import { APP_CONFIG } from '../../../../config/app.config.env';

import { ConfirmationService } from 'primeng/api';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ToolbarModule } from 'primeng/toolbar';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TooltipModule } from 'primeng/tooltip';
import { CheckboxModule } from 'primeng/checkbox';
import { TextareaModule } from 'primeng/textarea';
import { DividerModule } from 'primeng/divider';
import { MessageModule } from 'primeng/message';

interface Receta {
  receta_id: number;
  nombre: string;
  porciones: number;
  tiempo_prep_min: number;
  usuario_creador_id?: string | number;
  periodo_academico?: string | null;
  imagen_ruta?: string | null;
  asignatura_id: number | null;
  nombre_asignatura: string | null;
  autor: string;
  version_id: number | null;
  numero_version: string | null;
  estado_version: string | null;
  costo_unitario: number | null;
  precio_venta_sugerido: number | null;
}

interface Insumo {
  insumo_id: number;
  nombre_insumo: string;
  costo_unitario: number;
  unidad_medida: string;
  recetas_asociadas?: number;
}

interface IngredienteForm {
  insumo_id: number;
  nombre_insumo: string;
  unidad_medida: string;
  unidad_base_insumo?: string;
  cantidad: number;
  es_al_gusto: boolean;
}

const UNIDADES_CONV: Record<string, { familia: string; factor: number }> = {
  mg: { familia: 'MASA', factor: 0.001 }, miligramo: { familia: 'MASA', factor: 0.001 }, miligramos: { familia: 'MASA', factor: 0.001 },
  g: { familia: 'MASA', factor: 1 }, gr: { familia: 'MASA', factor: 1 }, grs: { familia: 'MASA', factor: 1 }, gramo: { familia: 'MASA', factor: 1 }, gramos: { familia: 'MASA', factor: 1 },
  oz: { familia: 'MASA', factor: 28.349523125 }, onza: { familia: 'MASA', factor: 28.349523125 }, onzas: { familia: 'MASA', factor: 28.349523125 },
  lb: { familia: 'MASA', factor: 453.59237 }, lbs: { familia: 'MASA', factor: 453.59237 }, libra: { familia: 'MASA', factor: 453.59237 }, libras: { familia: 'MASA', factor: 453.59237 },
  kg: { familia: 'MASA', factor: 1000 }, kilo: { familia: 'MASA', factor: 1000 }, kilos: { familia: 'MASA', factor: 1000 }, kilogramo: { familia: 'MASA', factor: 1000 }, kilogramos: { familia: 'MASA', factor: 1000 },
  ml: { familia: 'VOLUMEN', factor: 1 }, mililitro: { familia: 'VOLUMEN', factor: 1 }, mililitros: { familia: 'VOLUMEN', factor: 1 }, cc: { familia: 'VOLUMEN', factor: 1 },
  cdta: { familia: 'VOLUMEN', factor: 5 }, cucharadita: { familia: 'VOLUMEN', factor: 5 }, cucharaditas: { familia: 'VOLUMEN', factor: 5 }, tsp: { familia: 'VOLUMEN', factor: 5 },
  cda: { familia: 'VOLUMEN', factor: 15 }, cucharada: { familia: 'VOLUMEN', factor: 15 }, cucharadas: { familia: 'VOLUMEN', factor: 15 }, tbsp: { familia: 'VOLUMEN', factor: 15 },
  'oz fl': { familia: 'VOLUMEN', factor: 29.5735 }, 'fl oz': { familia: 'VOLUMEN', factor: 29.5735 },
  taza: { familia: 'VOLUMEN', factor: 240 }, tazas: { familia: 'VOLUMEN', factor: 240 }, cup: { familia: 'VOLUMEN', factor: 240 }, cups: { familia: 'VOLUMEN', factor: 240 },
  l: { familia: 'VOLUMEN', factor: 1000 }, lt: { familia: 'VOLUMEN', factor: 1000 }, lts: { familia: 'VOLUMEN', factor: 1000 }, litro: { familia: 'VOLUMEN', factor: 1000 }, litros: { familia: 'VOLUMEN', factor: 1000 },
  u: { familia: 'CONTEO', factor: 1 }, ud: { familia: 'CONTEO', factor: 1 }, uds: { familia: 'CONTEO', factor: 1 }, unid: { familia: 'CONTEO', factor: 1 }, unidad: { familia: 'CONTEO', factor: 1 }, unidades: { familia: 'CONTEO', factor: 1 }, pieza: { familia: 'CONTEO', factor: 1 }, piezas: { familia: 'CONTEO', factor: 1 },
  docena: { familia: 'CONTEO', factor: 12 }, docenas: { familia: 'CONTEO', factor: 12 }
};

@Component({
  selector: 'app-recetario-maestro',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    SpinnerComponent,
    DialogModule,
    ButtonModule,
    InputTextModule,
    InputNumberModule,
    SelectModule,
    TableModule,
    TagModule,
    ToolbarModule,
    IconFieldModule,
    InputIconModule,
    ConfirmDialogModule,
    TooltipModule,
    CheckboxModule,
    TextareaModule,
    DividerModule,
    MessageModule,
  ],
  providers: [ConfirmationService],
  templateUrl: './recetario-maestro.component.html',
  styleUrl: './recetario-maestro.component.css'
})
export class RecetarioMaestroComponent implements OnInit {

  recetas: Receta[] = [];
  asignaturas: any[] = [];
  catalogoInsumos: Insumo[] = [];
  unidadesMedida: string[] = ['gramos', 'kilogramos', 'libras', 'onzas', 'ml', 'litros', 'tazas', 'cucharadas', 'cucharaditas', 'unidad', 'docena'];
  estudiantes: any[] = [];

  loading = true;
  error: string | null = null;
  imprimiendoId: number | null = null;

  searchTerm = '';
  categoriaSeleccionada = 'Todas';
  filtroPeriodo = '';
  periodoActivo = '2026-II';
  periodosCatalogo: string[] = ['2026-I', '2026-II', '2027-I'];

  // Opciones para los p-select (se recalculan cuando llegan las asignaturas)
  categoriaOptions: { label: string; value: string }[] = [{ label: 'Todas', value: 'Todas' }];
  asignaturaOptions: { label: string; value: number | null }[] = [{ label: 'Sin asignatura', value: null }];

  // ── MODAL 1: Crear / Editar receta ──────────────────────
  mostrarModalReceta = false;
  modoEdicion = false;
  recetaSeleccionadaId: number | null = null;
  usuarioActualId: string = '';
  esAdminReceta = false;

  formReceta = {
    nombre: '',
    porciones: 1,
    tiempo_prep_min: 0,
    precio_venta_sugerido: 0,
    asignatura_id: null as number | null,
    periodo_academico: '2026-II'
  };

  ingredientesNuevaReceta: IngredienteForm[] = [];
  pasosNuevaReceta: string[] = [];
  nuevoPasoTextoNueva = '';

  // ── Imagen del resultado de la receta ───────────────────
  imagenSeleccionada: File | null = null;
  imagenPreviewUrl: string | null = null;
  imagenActualRuta: string | null = null;
  subiendoImagenReceta = false;

  // ── Selector compartido de ingredientes ─────────────────
  selectorInsumoId: number | null = null;
  selectorCantidad: number = 1;
  selectorUnidad: string = '';
  selectorAlGusto: boolean = false; // "cantidad necesaria" (c/n): canela, aceite para freír, etc.

  nuevoInsumoNombre = '';
  nuevoInsumoCosto = 0;
  nuevoInsumoUnidad = '';

  // ── MODAL 2: Gestionar ingredientes (nueva versión) ──────
  mostrarModalIngredientes = false;
  recetaIngredientesId: number | null = null;
  recetaIngredientesNombre = '';
  numeroVersionActual: string | null = null;
  precioVentaActual = 0;
  ingredientesVersion: IngredienteForm[] = [];
  pasosVersion: string[] = [];
  nuevoPasoTextoVersion = '';
  guardandoVersion = false;

  // ── MODAL 3: Asignar receta a estudiante ─────────────────
  mostrarModalAsignar = false;
  recetaAsignarId: number | null = null;
  recetaAsignarNombre = '';
  recetaAsignarTitulacionId: number | null = null;
  estudianteSeleccionadoId: string | null = null;
  periodoAsignacion = '2026-II';
  asignando = false;

  // ── MODAL 4: Catálogo global de insumos (Crear / Editar / Eliminar) ──
  mostrarModalCatalogoInsumos = false;
  busquedaInsumo = '';
  mostrarFormCatalogoInsumo = false;
  insumoEditandoId: number | null = null;
  insumoEditandoRecetas = 0;
  guardandoCatalogoInsumo = false;
  formCatalogoInsumo = {
    nombre_insumo: '',
    unidad_medida: '',
    costo_unitario: 0
  };

  constructor(
    private recetasService: RecetasService,
    private asignaturasService: AsignaturasService,
    private insumosService: InsumosService,
    private estudiantesService: EstudiantesService,
    private parametrosService: ParametrosService,
    private notif: NotificacionService,
    private confirmacion: ConfirmationService
  ) {}

  ngOnInit(): void {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        const payload = JSON.parse(atob(token.split('.')[1]));
        this.usuarioActualId = String(payload.id || '');
        this.esAdminReceta = Number(payload.rol) === 1;
      }
    } catch {}
    this.cargarAsignaturas();
    this.cargarCatalogoParametros();
    this.cargarRecetas();
    this.cargarCatalogoInsumos();
    this.cargarEstudiantes();
  }

  puedeModificarReceta(receta: Receta): boolean {
    if (this.esAdminReceta) return true;
    if (!receta.usuario_creador_id || !this.usuarioActualId) return true;
    return String(receta.usuario_creador_id) === String(this.usuarioActualId);
  }

  // ─────────────────── CARGA DE DATOS ─────────────────────

  cargarRecetas(): void {
    this.loading = true;
    this.error = null;
    this.recetasService.obtenerRecetas().subscribe({
      next: (data: Receta[]) => { this.recetas = data; this.loading = false; },
      error: () => { this.error = 'No se pudieron cargar las recetas.'; this.loading = false; }
    });
  }

  cargarAsignaturas(): void {
    this.asignaturasService.obtenerAsignaturas().subscribe({
      next: (data) => {
        this.asignaturas = data;
        this.categoriaOptions = [
          { label: 'Todas', value: 'Todas' },
          ...data.map((a: any) => ({ label: a.nombre_asignatura, value: a.nombre_asignatura }))
        ];
        this.asignaturaOptions = [
          { label: 'Sin asignatura', value: null },
          ...data.map((a: any) => ({ label: a.nombre_asignatura, value: a.asignatura_id }))
        ];
      },
      error: (err) => console.error('Error asignaturas:', err)
    });
  }

  cargarCatalogoInsumos(): void {
    this.insumosService.obtenerInsumos().subscribe({
      next: (data) => (this.catalogoInsumos = data),
      error: (err) => console.error('Error insumos:', err)
    });
  }

  cargarCatalogoParametros(): void {
    this.parametrosService.obtenerCatalogo().subscribe({
      next: (cat) => {
        if (Array.isArray(cat?.unidades_medida) && cat.unidades_medida.length > 0) {
          this.unidadesMedida = cat.unidades_medida;
        }
        if (Array.isArray(cat?.periodos_academicos) && cat.periodos_academicos.length > 0) {
          this.periodosCatalogo = cat.periodos_academicos;
        }
        const activo = cat?.config_general?.periodo_activo || cat?.config?.periodo_activo;
        if (activo) {
          this.periodoActivo = activo;
        }
        if (!this.filtroPeriodo) {
          this.filtroPeriodo = this.periodoActivo;
        }
        this.formReceta.periodo_academico = this.periodoActivo;
        this.periodoAsignacion = this.periodoActivo;
      },
      error: () => {
        if (!this.filtroPeriodo) {
          this.filtroPeriodo = this.periodoActivo;
        }
      }
    });
  }

  cargarEstudiantes(): void {
    this.estudiantesService.getEstudiantes().subscribe({
      next: (data) => (this.estudiantes = data),
      error: (err) => console.error('Error estudiantes:', err)
    });
  }

  // ─────────────────── FILTRO ─────────────────────────────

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

  get periodoSelectorOptions(): { label: string; value: string }[] {
    const set = new Set<string>(this.periodosCatalogo);
    if (this.periodoActivo) set.add(this.periodoActivo);
    return Array.from(set).sort().reverse().map(p => ({
      label: p === this.periodoActivo ? `${p} (Actual)` : p,
      value: p
    }));
  }

  get recetasFiltradas(): Receta[] {
    return this.recetas.filter(r => {
      const b = r.nombre.toLowerCase().includes(this.searchTerm.toLowerCase());
      const c = this.categoriaSeleccionada === 'Todas' || r.nombre_asignatura === this.categoriaSeleccionada;
      const p = !this.filtroPeriodo || (r.periodo_academico || this.periodoActivo) === this.filtroPeriodo;
      return b && c && p;
    });
  }

  estadoSeverity(estado: string | null): 'warn' | 'success' | 'secondary' {
    if (estado === 'BORRADOR') return 'warn';
    if (estado === 'APROBADA') return 'success';
    return 'secondary';
  }

  get insumoOptions(): { label: string; value: number }[] {
    return this.catalogoInsumos.map(i => {
      const costoNum = Number(i.costo_unitario || 0);
      const costoTexto = costoNum > 0 ? ` · $${this.formatearCostoInsumo(costoNum)}/${i.unidad_medida}` : '';
      return {
        label: `${i.nombre_insumo} (${i.unidad_medida})${costoTexto}`,
        value: i.insumo_id
      };
    });
  }

  get unidadInsumoSeleccionado(): string {
    if (this.selectorUnidad) return this.selectorUnidad;
    if (!this.selectorInsumoId) return '';
    const insumo = this.catalogoInsumos.find(i => Number(i.insumo_id) === Number(this.selectorInsumoId));
    return insumo?.unidad_medida || '';
  }

  get unidadesSelectorOptions(): string[] {
    const base = new Set<string>(this.unidadesMedida);
    if (this.selectorUnidad) base.add(this.selectorUnidad);
    const insumo = this.catalogoInsumos.find(i => Number(i.insumo_id) === Number(this.selectorInsumoId));
    if (insumo?.unidad_medida) base.add(insumo.unidad_medida);
    return Array.from(base);
  }

  alCambiarInsumoSelector(): void {
    const insumo = this.catalogoInsumos.find(i => Number(i.insumo_id) === Number(this.selectorInsumoId));
    this.selectorUnidad = insumo?.unidad_medida || this.unidadesMedida[0] || 'gramos';
  }

  factorConversionLocal(origen: string, destino: string): number | null {
    const o = String(origen || '').trim().toLowerCase();
    const d = String(destino || '').trim().toLowerCase();
    if (!o || !d || o === d) return 1;
    const io = UNIDADES_CONV[o];
    const id = UNIDADES_CONV[d];
    if (!io || !id || io.familia !== id.familia) return null;
    return io.factor / id.factor;
  }

  estimarSubtotalIngrediente(ing: IngredienteForm): { subtotal: number; convertible: boolean; unidadBase: string } {
    const insumo = this.catalogoInsumos.find(i => Number(i.insumo_id) === Number(ing.insumo_id));
    const unidadBase = ing.unidad_base_insumo || insumo?.unidad_medida || ing.unidad_medida;
    if (ing.es_al_gusto || !insumo || Number(ing.cantidad) <= 0) {
      return { subtotal: 0, convertible: true, unidadBase };
    }
    const factor = this.factorConversionLocal(ing.unidad_medida, unidadBase);
    if (factor === null) {
      return { subtotal: 0, convertible: false, unidadBase };
    }
    const sub = Math.round(Number(ing.cantidad) * factor * Number(insumo.costo_unitario || 0) * 100) / 100;
    return { subtotal: sub, convertible: true, unidadBase };
  }

  costoTotalEstimadoLista(lista: IngredienteForm[]): number {
    const sum = lista.reduce((acc, ing) => acc + this.estimarSubtotalIngrediente(ing).subtotal, 0);
    return Math.round(sum * 100) / 100;
  }

  urlImagen(ruta: string | null | undefined): string {
    if (!ruta) return '';
    const raiz = APP_CONFIG.apiUrl.replace(/\/api\/?$/, '');
    return `${raiz}${ruta}`;
  }

  onImagenRecetaSeleccionada(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const file = input.files[0];
    this.imagenSeleccionada = file;
    const reader = new FileReader();
    reader.onload = () => {
      this.imagenPreviewUrl = typeof reader.result === 'string' ? reader.result : null;
    };
    reader.readAsDataURL(file);
  }

  limpiarImagenSeleccionada(): void {
    this.imagenSeleccionada = null;
    this.imagenPreviewUrl = null;
  }

  eliminarImagenActualReceta(): void {
    if (!this.recetaSeleccionadaId || !this.imagenActualRuta || this.subiendoImagenReceta) return;
    this.subiendoImagenReceta = true;
    this.recetasService.eliminarImagen(this.recetaSeleccionadaId).subscribe({
      next: () => {
        this.subiendoImagenReceta = false;
        this.imagenActualRuta = null;
        this.limpiarImagenSeleccionada();
        this.notif.exito('Imagen del resultado eliminada.');
        this.cargarRecetas();
      },
      error: (err) => {
        this.subiendoImagenReceta = false;
        this.notif.error(err?.error?.error || 'No se pudo eliminar la imagen.');
      }
    });
  }

  get insumosFiltrados(): Insumo[] {
    const q = this.busquedaInsumo.trim().toLowerCase();
    if (!q) return this.catalogoInsumos;
    return this.catalogoInsumos.filter(i =>
      i.nombre_insumo.toLowerCase().includes(q) || i.unidad_medida.toLowerCase().includes(q)
    );
  }

  formatearCostoInsumo(valor: number | string | null | undefined): string {
    const n = Number(valor || 0);
    if (!Number.isFinite(n)) return '0.00';
    const fixed4 = n.toFixed(4);
    // Mostrar al menos 2 decimales y hasta 4 si tiene precisión menor al centavo
    const trimmed = fixed4.replace(/0+$/, '');
    const decPart = trimmed.split('.')[1] || '';
    return decPart.length <= 2 ? n.toFixed(2) : trimmed;
  }

  get estudianteOptions(): { label: string; value: string }[] {
    return this.estudiantes.map(e => ({ label: `${e.nombre} ${e.apellido} (${e.codigo_estudiante})${e.cedula ? ' · CI ' + e.cedula : ''}`, value: e.estudiante_id }));
  }

  // ─────────────────── MODAL 1 ────────────────────────────

  abrirModalNuevaReceta(): void {
    this.modoEdicion = false;
    this.recetaSeleccionadaId = null;
    this.formReceta = {
      nombre: '',
      porciones: 1,
      tiempo_prep_min: 0,
      precio_venta_sugerido: 0,
      asignatura_id: null,
      periodo_academico: this.filtroPeriodo || this.periodoActivo
    };
    this.ingredientesNuevaReceta = [];
    this.pasosNuevaReceta = [];
    this.nuevoPasoTextoNueva = '';
    this.imagenActualRuta = null;
    this.limpiarImagenSeleccionada();
    this.resetSelectorIngrediente();
    this.mostrarModalReceta = true;
  }

  editarReceta(receta: Receta): void {
    this.modoEdicion = true;
    this.recetaSeleccionadaId = receta.receta_id;
    this.imagenActualRuta = receta.imagen_ruta || null;
    this.limpiarImagenSeleccionada();
    this.formReceta = {
      nombre: receta.nombre,
      porciones: receta.porciones,
      tiempo_prep_min: receta.tiempo_prep_min,
      precio_venta_sugerido: Number(receta.precio_venta_sugerido || 0),
      asignatura_id: receta.asignatura_id,
      periodo_academico: receta.periodo_academico || this.periodoActivo
    };
    this.mostrarModalReceta = true;
  }

  cerrarModal(): void {
    this.mostrarModalReceta = false;
    this.recetaSeleccionadaId = null;
    this.imagenActualRuta = null;
    this.limpiarImagenSeleccionada();
    this.ingredientesNuevaReceta = [];   // ← limpiar siempre al cerrar
    this.pasosNuevaReceta = [];
    this.nuevoPasoTextoNueva = '';
    this.resetSelectorIngrediente();
  }

  guardarReceta(): void {
    if (!this.formReceta.nombre.trim()) {
      this.notif.advertencia('El nombre de la receta es obligatorio.');
      return;
    }

    if (this.modoEdicion && this.recetaSeleccionadaId) {
      const idEditar = this.recetaSeleccionadaId;
      const archivoPendiente = this.imagenSeleccionada;
      this.recetasService.actualizarReceta(idEditar, this.formReceta).subscribe({
        next: () => {
          if (archivoPendiente) {
            this.subiendoImagenReceta = true;
            this.recetasService.subirImagen(idEditar, archivoPendiente).subscribe({
              next: () => {
                this.subiendoImagenReceta = false;
                this.notif.exito('Receta e imagen del resultado actualizadas.');
                this.cerrarModal();
                this.cargarRecetas();
              },
              error: (errImg) => {
                this.subiendoImagenReceta = false;
                this.notif.advertencia(errImg?.error?.error || 'Receta actualizada, pero no se pudo subir la imagen.');
                this.cerrarModal();
                this.cargarRecetas();
              }
            });
          } else {
            this.notif.exito('Receta actualizada correctamente');
            this.cerrarModal();
            this.cargarRecetas();
          }
        },
        error: (err) => this.notif.error(err?.error?.error || 'Error al actualizar la receta.')
      });
    } else {
      // ─── BUG FIX: si quedó algo seleccionado en el selector sin presionar "+",
      //     lo agregamos automáticamente antes de guardar
      if (this.selectorInsumoId) {
        this.agregarIngrediente('nueva');
      }
      // Mismo guard para un paso de preparación escrito pero no agregado a la lista
      if (this.nuevoPasoTextoNueva.trim()) {
        this.agregarPaso('nueva');
      }

      const invalido = this.validarListaIngredientes(this.ingredientesNuevaReceta);
      if (invalido) {
        this.notif.advertencia(invalido);
        return;
      }

      const payload = {
        ...this.formReceta,
        insumos: this.ingredientesNuevaReceta.map(i => ({
          insumo_id: i.insumo_id,
          cantidad: i.es_al_gusto ? 0 : Number(i.cantidad),
          unidad_medida: i.unidad_medida,
          es_al_gusto: i.es_al_gusto
        })),
        contenido_json: this.pasosNuevaReceta.length > 0 ? { pasos: this.pasosNuevaReceta } : null
      };

      const archivoPendiente = this.imagenSeleccionada;
      this.recetasService.crearReceta(payload).subscribe({
        next: (resp) => {
          const nuevaId = resp?.receta?.receta_id;
          if (nuevaId && archivoPendiente) {
            this.subiendoImagenReceta = true;
            this.recetasService.subirImagen(nuevaId, archivoPendiente).subscribe({
              next: () => {
                this.subiendoImagenReceta = false;
                this.notif.exito('Receta y foto del resultado guardadas correctamente.');
                this.cerrarModal();
                this.cargarRecetas();
              },
              error: (errImg) => {
                this.subiendoImagenReceta = false;
                this.notif.advertencia(errImg?.error?.error || 'Receta creada, pero no se pudo subir la imagen.');
                this.cerrarModal();
                this.cargarRecetas();
              }
            });
          } else {
            const total = resp?.message || 'Receta creada correctamente';
            this.notif.exito(total);
            this.cerrarModal();
            this.cargarRecetas();
          }
        },
        error: (err) => this.notif.error(err?.error?.error || 'Error al crear la receta.')
      });
    }
  }

  eliminarReceta(receta: Receta): void {
    this.confirmacion.confirm({
      header: 'Eliminar receta',
      message: `¿Seguro que deseas eliminar la receta "${receta.nombre}"? Esta acción no se puede deshacer.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => {
        this.recetasService.eliminarReceta(receta.receta_id).subscribe({
          next: () => { this.notif.exito('Receta eliminada'); this.cargarRecetas(); },
          error: (err) => this.notif.error(err?.error?.error || 'Error al eliminar la receta.')
        });
      }
    });
  }

  // ─────────────────── INGREDIENTES ───────────────────────

  resetSelectorIngrediente(): void {
    this.selectorInsumoId = null;
    this.selectorCantidad = 1;
    this.selectorUnidad = '';
    this.selectorAlGusto = false;
  }

  agregarIngrediente(target: 'nueva' | 'version'): void {
    const idNum = Number(this.selectorInsumoId);
    const cantNum = this.selectorAlGusto ? 0 : Number(this.selectorCantidad);

    if (!idNum || (!this.selectorAlGusto && cantNum <= 0)) {
      this.notif.advertencia('Selecciona un insumo y una cantidad mayor a 0 (o marca "cantidad al gusto").');
      return;
    }

    const insumo = this.catalogoInsumos.find(i => Number(i.insumo_id) === idNum);
    if (!insumo) {
      this.notif.error('Insumo no encontrado en el catálogo. Recarga la página e intenta de nuevo.');
      return;
    }

    const unidadElegida = (this.selectorUnidad || insumo.unidad_medida || 'unidad').trim().slice(0, 20);
    const lista = target === 'nueva' ? this.ingredientesNuevaReceta : this.ingredientesVersion;

    const existente = lista.find(i => Number(i.insumo_id) === idNum);
    if (existente) {
      if (this.selectorAlGusto || existente.es_al_gusto) {
        existente.es_al_gusto = true;
        existente.cantidad = 0;
      } else if (existente.unidad_medida.toLowerCase() === unidadElegida.toLowerCase()) {
        existente.cantidad = Number((existente.cantidad + cantNum).toFixed(3));
      } else {
        // Si cambió de unidad para el mismo insumo, reemplaza con la nueva cantidad y unidad elegida
        existente.cantidad = cantNum;
        existente.unidad_medida = unidadElegida;
      }
    } else {
      lista.push({
        insumo_id: insumo.insumo_id,
        nombre_insumo: insumo.nombre_insumo,
        unidad_medida: unidadElegida,
        unidad_base_insumo: insumo.unidad_medida,
        cantidad: cantNum,
        es_al_gusto: this.selectorAlGusto
      });
    }

    this.resetSelectorIngrediente();
  }

  quitarIngrediente(target: 'nueva' | 'version', index: number): void {
    const lista = target === 'nueva' ? this.ingredientesNuevaReceta : this.ingredientesVersion;
    lista.splice(index, 1);
  }

  toggleAlGustoIngrediente(ing: IngredienteForm): void {
    ing.es_al_gusto = !ing.es_al_gusto;
    if (ing.es_al_gusto) {
      ing.cantidad = 0;
    } else if (!ing.cantidad || Number(ing.cantidad) <= 0) {
      ing.cantidad = 1;
    }
  }

  private validarListaIngredientes(lista: IngredienteForm[]): string | null {
    for (const ing of lista) {
      if (!ing.es_al_gusto && (!Number.isFinite(Number(ing.cantidad)) || Number(ing.cantidad) <= 0)) {
        return `La cantidad de "${ing.nombre_insumo}" debe ser mayor a 0 (o márcalo como al gusto).`;
      }
    }
    return null;
  }

  // ─────────────────── PASOS DE PREPARACIÓN ───────────────
  // Se guardan en recetas_versiones.contenido_json como { pasos: string[] }

  agregarPaso(target: 'nueva' | 'version'): void {
    const texto = target === 'nueva' ? this.nuevoPasoTextoNueva : this.nuevoPasoTextoVersion;
    if (!texto || !texto.trim()) {
      this.notif.advertencia('Escribe el paso antes de agregarlo.');
      return;
    }

    if (target === 'nueva') {
      this.pasosNuevaReceta.push(texto.trim());
      this.nuevoPasoTextoNueva = '';
    } else {
      this.pasosVersion.push(texto.trim());
      this.nuevoPasoTextoVersion = '';
    }
  }

  quitarPaso(target: 'nueva' | 'version', index: number): void {
    const lista = target === 'nueva' ? this.pasosNuevaReceta : this.pasosVersion;
    lista.splice(index, 1);
  }

  moverPaso(target: 'nueva' | 'version', index: number, direccion: -1 | 1): void {
    const lista = target === 'nueva' ? this.pasosNuevaReceta : this.pasosVersion;
    const nuevoIndex = index + direccion;
    if (nuevoIndex < 0 || nuevoIndex >= lista.length) return;
    [lista[index], lista[nuevoIndex]] = [lista[nuevoIndex], lista[index]];
  }

  crearInsumoRapido(target: 'nueva' | 'version'): void {
    const costo = this.nuevoInsumoCosto === null || this.nuevoInsumoCosto === undefined ? 0 : Number(this.nuevoInsumoCosto);
    if (!this.nuevoInsumoNombre.trim() || !this.nuevoInsumoUnidad.trim() || costo < 0) {
      this.notif.advertencia('Completa nombre, unidad de medida y costo unitario válido (0 o mayor).');
      return;
    }
    this.insumosService.crearInsumo({
      nombre_insumo: this.nuevoInsumoNombre.trim(),
      costo_unitario: costo,
      unidad_medida: this.nuevoInsumoUnidad.trim()
    }).subscribe({
      next: (resp) => {
        const nuevo: Insumo = resp.insumo;
        this.catalogoInsumos = [...this.catalogoInsumos, nuevo].sort((a, b) =>
          a.nombre_insumo.localeCompare(b.nombre_insumo)
        );
        this.selectorInsumoId = nuevo.insumo_id;
        this.selectorUnidad = nuevo.unidad_medida;
        this.nuevoInsumoNombre = '';
        this.nuevoInsumoCosto = 0;
        this.nuevoInsumoUnidad = '';
        this.notif.exito(`Insumo "${nuevo.nombre_insumo}" creado y seleccionado. Ahora indica la cantidad para esta receta y presiona "Agregar".`);
      },
      error: (err) => this.notif.error(err?.error?.error || 'No se pudo crear el insumo.')
    });
  }

  // ─────────────────── MODAL 4: CATÁLOGO DE INSUMOS ───────

  abrirModalCatalogoInsumos(): void {
    this.busquedaInsumo = '';
    this.cancelarFormCatalogoInsumo();
    this.cargarCatalogoInsumos();
    this.mostrarModalCatalogoInsumos = true;
  }

  cerrarModalCatalogoInsumos(): void {
    this.mostrarModalCatalogoInsumos = false;
    this.cancelarFormCatalogoInsumo();
  }

  iniciarNuevoInsumoCatalogo(): void {
    this.insumoEditandoId = null;
    this.insumoEditandoRecetas = 0;
    this.formCatalogoInsumo = { nombre_insumo: '', unidad_medida: '', costo_unitario: 0 };
    this.mostrarFormCatalogoInsumo = true;
  }

  iniciarEdicionInsumoCatalogo(insumo: Insumo): void {
    this.insumoEditandoId = insumo.insumo_id;
    this.insumoEditandoRecetas = Number(insumo.recetas_asociadas || 0);
    this.formCatalogoInsumo = {
      nombre_insumo: insumo.nombre_insumo,
      unidad_medida: insumo.unidad_medida,
      costo_unitario: Number(insumo.costo_unitario || 0)
    };
    this.mostrarFormCatalogoInsumo = true;
  }

  cancelarFormCatalogoInsumo(): void {
    this.mostrarFormCatalogoInsumo = false;
    this.insumoEditandoId = null;
    this.insumoEditandoRecetas = 0;
    this.formCatalogoInsumo = { nombre_insumo: '', unidad_medida: '', costo_unitario: 0 };
  }

  guardarInsumoCatalogo(): void {
    const nombre = (this.formCatalogoInsumo.nombre_insumo || '').trim();
    const unidad = (this.formCatalogoInsumo.unidad_medida || '').trim();
    const costo = this.formCatalogoInsumo.costo_unitario == null ? 0 : Number(this.formCatalogoInsumo.costo_unitario);

    if (nombre.length < 2) {
      this.notif.advertencia('El nombre del insumo debe tener al menos 2 caracteres.');
      return;
    }
    if (!unidad) {
      this.notif.advertencia('La unidad de medida es obligatoria.');
      return;
    }
    if (!Number.isFinite(costo) || costo < 0 || costo > 100000) {
      this.notif.advertencia('El costo unitario debe ser un número entre 0 y 100000.');
      return;
    }

    const payload = { nombre_insumo: nombre, unidad_medida: unidad, costo_unitario: costo };
    this.guardandoCatalogoInsumo = true;

    if (this.insumoEditandoId) {
      const idActualizado = this.insumoEditandoId;
      this.insumosService.actualizarInsumo(idActualizado, payload).subscribe({
        next: (resp) => {
          const actualizado: Insumo = resp.insumo;
          this.catalogoInsumos = this.catalogoInsumos
            .map(i => (Number(i.insumo_id) === Number(idActualizado) ? actualizado : i))
            .sort((a, b) => a.nombre_insumo.localeCompare(b.nombre_insumo));

          // Sincronizar etiquetas si hay un modal de receta abierto con ese insumo
          for (const lista of [this.ingredientesNuevaReceta, this.ingredientesVersion]) {
            for (const item of lista) {
              if (Number(item.insumo_id) === Number(idActualizado)) {
                item.nombre_insumo = actualizado.nombre_insumo;
                item.unidad_medida = actualizado.unidad_medida;
              }
            }
          }

          if (Number(actualizado.recetas_asociadas || 0) > 0) {
            this.cargarRecetas();
          }

          this.notif.exito('Insumo actualizado correctamente.');
          this.guardandoCatalogoInsumo = false;
          this.cancelarFormCatalogoInsumo();
        },
        error: (err) => {
          this.notif.error(err?.error?.error || 'No se pudo actualizar el insumo.');
          this.guardandoCatalogoInsumo = false;
        }
      });
    } else {
      this.insumosService.crearInsumo(payload).subscribe({
        next: (resp) => {
          const nuevo: Insumo = resp.insumo;
          this.catalogoInsumos = [...this.catalogoInsumos, nuevo].sort((a, b) =>
            a.nombre_insumo.localeCompare(b.nombre_insumo)
          );
          this.notif.exito(`Insumo "${nuevo.nombre_insumo}" creado correctamente.`);
          this.guardandoCatalogoInsumo = false;
          this.cancelarFormCatalogoInsumo();
        },
        error: (err) => {
          this.notif.error(err?.error?.error || 'No se pudo crear el insumo.');
          this.guardandoCatalogoInsumo = false;
        }
      });
    }
  }

  eliminarInsumoCatalogo(insumo: Insumo): void {
    this.confirmacion.confirm({
      header: 'Eliminar insumo del catálogo',
      message: `¿Seguro que deseas eliminar "${insumo.nombre_insumo}" (${insumo.unidad_medida}) del catálogo?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => {
        this.insumosService.eliminarInsumo(insumo.insumo_id).subscribe({
          next: () => {
            this.catalogoInsumos = this.catalogoInsumos.filter(i => Number(i.insumo_id) !== Number(insumo.insumo_id));
            if (Number(this.selectorInsumoId) === Number(insumo.insumo_id)) {
              this.selectorInsumoId = null;
            }
            if (Number(this.insumoEditandoId) === Number(insumo.insumo_id)) {
              this.cancelarFormCatalogoInsumo();
            }
            this.notif.exito(`Insumo "${insumo.nombre_insumo}" eliminado.`);
          },
          error: (err) => this.notif.error(err?.error?.error || 'No se pudo eliminar el insumo.')
        });
      }
    });
  }

  // ─────────────────── MODAL 2 ────────────────────────────

  imprimirReceta(receta: Receta): void {
    this.imprimiendoId = receta.receta_id;
    this.recetasService.exportarPdf(receta.receta_id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `receta-${receta.nombre}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
        this.imprimiendoId = null;
      },
      error: () => {
        this.notif.error('No se pudo generar el PDF de la receta.');
        this.imprimiendoId = null;
      }
    });
  }

  abrirModalIngredientes(receta: Receta): void {
    this.recetaIngredientesId = receta.receta_id;
    this.recetaIngredientesNombre = receta.nombre;
    this.resetSelectorIngrediente();

    this.recetasService.obtenerRecetaPorId(receta.receta_id).subscribe({
      next: (detalle) => {
        this.numeroVersionActual = detalle.ultima_version?.numero_version || null;
        this.precioVentaActual = detalle.ultima_version?.precio_venta_sugerido || 0;
        this.ingredientesVersion = (detalle.insumos || []).map((i: any) => ({
          insumo_id: Number(i.insumo_id),
          nombre_insumo: i.nombre_insumo,
          unidad_medida: i.unidad_medida,
          unidad_base_insumo: i.unidad_base_insumo || i.unidad_medida,
          cantidad: Number(i.cantidad),
          // La BD no tiene columna es_al_gusto; se infiere de cantidad === 0
          // (nunca tendría sentido guardar 0 de un ingrediente real).
          es_al_gusto: Number(i.cantidad) === 0
        }));
        // Precarga los pasos de la última versión para que el docente los edite
        // en vez de tener que volver a escribirlos desde cero.
        this.pasosVersion = detalle.ultima_version?.contenido_json?.pasos
          ? [...detalle.ultima_version.contenido_json.pasos]
          : [];
        this.nuevoPasoTextoVersion = '';
        this.mostrarModalIngredientes = true;
      },
      error: () => this.notif.error('No se pudo cargar el detalle de la receta.')
    });
  }

  cerrarModalIngredientes(): void {
    this.mostrarModalIngredientes = false;
    this.recetaIngredientesId = null;
    this.ingredientesVersion = [];
    this.pasosVersion = [];
    this.nuevoPasoTextoVersion = '';
  }

  private incrementarVersion(actual: string | null): string {
    if (!actual) return '1.0';
    const n = parseFloat(actual);
    return isNaN(n) ? '1.0' : (n + 0.1).toFixed(1);
  }

  guardarNuevaVersion(): void {
    if (!this.recetaIngredientesId) return;

    // Auto-agregar si quedó algo en el selector
    if (this.selectorInsumoId) {
      this.agregarIngrediente('version');
    }
    if (this.nuevoPasoTextoVersion.trim()) {
      this.agregarPaso('version');
    }

    if (this.ingredientesVersion.length === 0) {
      this.notif.advertencia('Agrega al menos un ingrediente antes de guardar la versión.');
      return;
    }

    const invalido = this.validarListaIngredientes(this.ingredientesVersion);
    if (invalido) {
      this.notif.advertencia(invalido);
      return;
    }

    const nuevoNumero = this.incrementarVersion(this.numeroVersionActual);
    const payload = {
      numero_version: nuevoNumero,
      precio_venta_sugerido: this.precioVentaActual,
      insumos: this.ingredientesVersion.map(i => ({
        insumo_id: i.insumo_id,
        cantidad: i.es_al_gusto ? 0 : Number(i.cantidad),
        unidad_medida: i.unidad_medida,
        es_al_gusto: i.es_al_gusto
      })),
      contenido_json: this.pasosVersion.length > 0 ? { pasos: this.pasosVersion } : null
    };

    this.guardandoVersion = true;
    this.recetasService.crearVersion(this.recetaIngredientesId, payload).subscribe({
      next: () => {
        this.notif.exito(`Versión ${nuevoNumero} creada con ${this.ingredientesVersion.length} ingrediente(s). Pendiente de aprobación.`);
        this.guardandoVersion = false;
        this.cerrarModalIngredientes();
        this.cargarRecetas();
      },
      error: (err) => {
        this.notif.error(err?.error?.error || 'No se pudo guardar la nueva versión.');
        this.guardandoVersion = false;
      }
    });
  }

  // ─────────────────── APROBAR VERSIÓN ────────────────────

  aprobarVersionReceta(receta: Receta): void {
    if (!receta.version_id) {
      this.notif.advertencia('Esta receta no tiene una versión para aprobar.');
      return;
    }
    this.confirmacion.confirm({
      header: 'Aprobar versión',
      message: `¿Aprobar versión ${receta.numero_version} de "${receta.nombre}"? Quedará visible para los estudiantes.`,
      icon: 'pi pi-question-circle',
      acceptLabel: 'Aprobar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-success',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => {
        this.recetasService.aprobarVersion(receta.version_id!).subscribe({
          next: () => { this.notif.exito('Versión aprobada.'); this.cargarRecetas(); },
          error: (err) => this.notif.error(err?.error?.error || 'No se pudo aprobar la versión.')
        });
      }
    });
  }

  // ─────────────────── MODAL 3 ────────────────────────────

  abrirModalAsignar(receta: Receta): void {
    this.recetaAsignarId = receta.receta_id;
    this.recetaAsignarNombre = receta.nombre;
    this.recetaAsignarTitulacionId = this.asignaturas.find(a => a.asignatura_id === receta.asignatura_id)?.titulacion_id ?? null;
    this.estudianteSeleccionadoId = null;
    this.periodoAsignacion = this.periodoActivo;
    this.mostrarModalAsignar = true;
  }

  cerrarModalAsignar(): void {
    this.mostrarModalAsignar = false;
    this.recetaAsignarId = null;
    this.recetaAsignarTitulacionId = null;
  }

  confirmarAsignacion(): void {
    if (!this.recetaAsignarId || !this.estudianteSeleccionadoId) {
      this.notif.advertencia('Selecciona un estudiante.');
      return;
    }

    const estudiante = this.estudiantes.find(e => e.estudiante_id === this.estudianteSeleccionadoId);
    const titsEst: number[] = Array.isArray(estudiante?.titulaciones_ids) && estudiante.titulaciones_ids.length > 0
      ? estudiante.titulaciones_ids.map(Number)
      : (estudiante?.titulacion_id ? [Number(estudiante.titulacion_id)] : []);
    const cruzaTitulacion = this.recetaAsignarTitulacionId && titsEst.length > 0
      && !titsEst.includes(Number(this.recetaAsignarTitulacionId));

    if (cruzaTitulacion) {
      this.confirmacion.confirm({
        header: 'Receta de otra titulación',
        message: `"${this.recetaAsignarNombre}" pertenece a una titulación distinta a la de ${estudiante.nombre} ${estudiante.apellido}. ¿Confirmas que quieres asignarla de todas formas?`,
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: 'Sí, asignar',
        rejectLabel: 'Cancelar',
        acceptButtonStyleClass: 'p-button-warning',
        rejectButtonStyleClass: 'p-button-text',
        accept: () => this.ejecutarAsignacion()
      });
      return;
    }

    this.ejecutarAsignacion();
  }

  private ejecutarAsignacion(): void {
    this.asignando = true;
    this.recetasService.asignarReceta(this.recetaAsignarId!, this.estudianteSeleccionadoId!, this.periodoAsignacion).subscribe({
      next: (resp) => { this.notif.exito(resp?.message || 'Receta asignada.'); this.asignando = false; this.cerrarModalAsignar(); },
      error: (err) => { this.notif.error(err?.error?.error || 'No se pudo asignar la receta.'); this.asignando = false; }
    });
  }
}
