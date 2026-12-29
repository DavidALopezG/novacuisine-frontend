import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { UsuariosService } from '../../../../services/usuarios/usuarios.service';
import { TitulacionesService } from '../../../../services/titulaciones/titulaciones.service';
import { ParametrosService } from '../../../../services/parametros/parametros.service';
import { NotificacionService } from '../../../../services/notificacion/notificacion.service';
import { SpinnerComponent } from '../../../../shared/spinner/spinner.component';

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
import { PasswordModule } from 'primeng/password';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { MessageModule } from 'primeng/message';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TooltipModule } from 'primeng/tooltip';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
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
    PasswordModule,
    ToggleSwitchModule,
    MessageModule,
    ConfirmDialogModule,
    TooltipModule,
  ],
  providers: [ConfirmationService],
  templateUrl: './usuarios-form.component.html',
  styleUrls: ['./usuarios-form.component.css']
})
export class UsuariosComponent implements OnInit {

  usuarios: any[] = [];
  usuarioForm!: FormGroup;
  mostrarForm = false;
  editando = false;
  usuarioSeleccionadoId: string | null = null;
  rolOriginalEdicion: number | null = null;

  loading = false;
  error: string | null = null;

  // Filtros básicos de la tabla
  filtroTexto = '';
  filtroRol = 'Todos';

  rolOptions = [
    { label: 'Administrador', value: 1 },
    { label: 'Profesor', value: 2 },
    { label: 'Estudiante', value: 3 }
  ];

  get rolOptionsDisponibles() {
    if (!this.editando) return this.rolOptions;
    if (this.rolOriginalEdicion === 3) {
      return [{ label: 'Estudiante', value: 3 }];
    }
    return this.rolOptions.filter(r => r.value !== 3);
  }

  filtroRolOptions = [
    { label: 'Todos los roles', value: 'Todos' },
    { label: 'Administrador', value: 'Administrador' },
    { label: 'Profesor', value: 'Profesor' },
    { label: 'Estudiante', value: 'Estudiante' }
  ];

  // Catálogo de titulaciones (solo se usa cuando el rol elegido es Estudiante)
  titulaciones: any[] = [];
  maxTitulacionesPermitidas = 3;

  get titulacionOptions(): { label: string; value: number }[] {
    return this.titulaciones.map(t => ({ label: t.nombre_titulacion, value: t.titulacion_id }));
  }

  constructor(
    private fb: FormBuilder,
    private usuariosService: UsuariosService,
    private titulacionesService: TitulacionesService,
    private parametrosService: ParametrosService,
    private notif: NotificacionService,
    private confirmacion: ConfirmationService
  ) {}

  ngOnInit(): void {
    this.inicializarFormulario();
    this.cargarUsuarios();
    this.cargarTitulaciones();
    this.parametrosService.obtenerCatalogo().subscribe({
      next: (cat: any) => {
        const max = Number(cat?.config_general?.max_titulaciones_estudiante);
        if (Number.isInteger(max) && max >= 1) this.maxTitulacionesPermitidas = max;
      },
      error: () => {}
    });
  }

  cargarTitulaciones(): void {
    this.titulacionesService.obtenerTitulaciones().subscribe({
      next: (data) => (this.titulaciones = data),
      error: (err) => console.error('Error al cargar titulaciones:', err)
    });
  }

  inicializarFormulario() {
    this.usuarioForm = this.fb.group({
      usuario_id: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]], // cédula: 10 dígitos
      nombre_completo: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
      contrasena: ['', [Validators.maxLength(72)]], // obligatoria solo al crear; vacía en edición = no se cambia
      rol_id: [1, Validators.required],
      titulacion_id: [null], // compatibilidad
      titulaciones_ids: [[]], // solo aplica si rol_id = 3 (Estudiante)
      activo: [true]
    });
  }

  cargarUsuarios() {
    this.loading = true;
    this.error = null;

    this.usuariosService.getUsuarios().subscribe({
      next: (res) => {
        this.usuarios = res;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error cargando usuarios', err);
        this.error = 'Ocurrió un error al cargar la lista de usuarios. Intente de nuevo.';
        this.loading = false;
      }
    });
  }

  // Lista filtrada que se muestra en la tabla
  get usuariosFiltrados(): any[] {
    return this.usuarios.filter(u => {
      const coincideTexto =
        u.nombre_completo?.toLowerCase().includes(this.filtroTexto.toLowerCase()) ||
        u.email?.toLowerCase().includes(this.filtroTexto.toLowerCase()) ||
        String(u.usuario_id).toLowerCase().includes(this.filtroTexto.toLowerCase());

      const coincideRol = this.filtroRol === 'Todos' || this.obtenerRolNombre(u.rol_id) === this.filtroRol;

      return coincideTexto && coincideRol;
    });
  }

  abrirModalNuevoUsuario() {
    this.editando = false;
    this.usuarioSeleccionadoId = null;
    this.rolOriginalEdicion = null;
    this.usuarioForm.reset({ rol_id: 1, activo: true, titulaciones_ids: [] });
    this.mostrarForm = true;
  }

  editarUsuario(usuario: any) {
    this.mostrarForm = true;
    this.editando = true;
    this.usuarioSeleccionadoId = usuario.usuario_id;
    this.rolOriginalEdicion = Number(usuario.rol_id);

    this.usuarioForm.patchValue({
      usuario_id: usuario.usuario_id,
      nombre_completo: usuario.nombre_completo,
      email: usuario.email,
      contrasena: '',
      rol_id: usuario.rol_id,
      activo: usuario.activo
    });
  }

  guardando = false;

  private contrasenaSegura(pwd: string): boolean {
    return pwd.length >= 8 && /[A-Za-z]/.test(pwd) && /\d/.test(pwd);
  }

  private cedulaEcuatorianaValida(cedula: string): boolean {
    if (!/^\d{10}$/.test(cedula)) return false;
    const prov = parseInt(cedula.slice(0, 2), 10);
    if (!((prov >= 1 && prov <= 24) || prov === 30)) return false;
    const coef = [2, 1, 2, 1, 2, 1, 2, 1, 2];
    let suma = 0;
    for (let i = 0; i < 9; i++) {
      let p = parseInt(cedula[i], 10) * coef[i];
      if (p >= 10) p -= 9;
      suma += p;
    }
    const verificador = (10 - (suma % 10)) % 10;
    return verificador === parseInt(cedula[9], 10);
  }

  guardarUsuario() {
    if (this.guardando) return; // evita doble clic

    if (!this.usuarioForm.valid) {
      this.usuarioForm.markAllAsTouched();
      this.notif.advertencia('Revisa los campos: la cédula debe tener 10 dígitos, el correo ser válido y el nombre tener al menos 3 caracteres.');
      return;
    }

    if (!this.editando && !this.cedulaEcuatorianaValida(String(this.usuarioForm.value.usuario_id).trim())) {
      this.notif.advertencia('La cédula ingresada no es una cédula ecuatoriana válida.');
      return;
    }

    const contrasena = (this.usuarioForm.value.contrasena || '').trim();

    if (!this.editando && !contrasena) {
      this.notif.advertencia('Debes asignar una contraseña inicial para el nuevo usuario.');
      return;
    }
    if (contrasena && !this.contrasenaSegura(contrasena)) {
      this.notif.advertencia('La contraseña debe tener mínimo 8 caracteres, con letras y números.');
      return;
    }
    const titsSeleccionadas: number[] = Array.isArray(this.usuarioForm.value.titulaciones_ids)
      ? this.usuarioForm.value.titulaciones_ids.map(Number).filter(Boolean)
      : (this.usuarioForm.value.titulacion_id ? [Number(this.usuarioForm.value.titulacion_id)] : []);

    if (!this.editando && Number(this.usuarioForm.value.rol_id) === 3 && titsSeleccionadas.length === 0) {
      this.notif.advertencia('Selecciona al menos una titulación para el estudiante.');
      return;
    }
    if (!this.editando && Number(this.usuarioForm.value.rol_id) === 3 && titsSeleccionadas.length > this.maxTitulacionesPermitidas) {
      this.notif.advertencia(`Un estudiante puede cursar máximo ${this.maxTitulacionesPermitidas} titulación(es) simultáneamente.`);
      return;
    }
    this.guardando = true;

    if (this.editando && this.usuarioSeleccionadoId) {
      this.usuariosService.updateUsuario(
        this.usuarioSeleccionadoId,
        this.usuarioForm.value
      ).subscribe({
        next: () => {
          this.guardando = false;
          this.notif.exito('Usuario actualizado correctamente');
          this.cargarUsuarios();
          this.cerrarFormulario();
        },
        error: (err) => {
          this.guardando = false;
          this.notif.error(err?.error?.error || 'No se pudo actualizar el usuario.');
        }
      });
    } else {
      this.usuariosService.createUsuario({
        ...this.usuarioForm.value,
        titulacion_id: titsSeleccionadas[0] ?? null,
        titulaciones_ids: titsSeleccionadas
      }).subscribe({
        next: (resp) => {
          this.guardando = false;
          this.notif.exito(resp?.message || 'Usuario creado correctamente');
          this.cargarUsuarios();
          this.cerrarFormulario();
        },
        error: (err) => {
          this.guardando = false;
          this.notif.error(err?.error?.error || 'No se pudo crear el usuario.');
        }
      });
    }
  }

  // Activa o desactiva un usuario directamente desde la tabla (sin abrir el modal)
  toggleActivo(usuario: any) {
    const accion = usuario.activo ? 'desactivar' : 'activar';
    this.confirmacion.confirm({
      header: usuario.activo ? 'Desactivar usuario' : 'Activar usuario',
      message: `¿Seguro que deseas ${accion} a ${usuario.nombre_completo}?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: usuario.activo ? 'Desactivar' : 'Activar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: usuario.activo ? 'p-button-danger' : 'p-button-success',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => {
        this.usuariosService.updateUsuario(usuario.usuario_id, {
          nombre_completo: usuario.nombre_completo,
          email: usuario.email,
          rol_id: usuario.rol_id,
          activo: !usuario.activo
        }).subscribe({
          next: () => {
            this.notif.exito(`Usuario ${usuario.activo ? 'desactivado' : 'activado'} correctamente`);
            this.cargarUsuarios();
          },
          error: (err) => this.notif.error(err?.error?.error || 'No se pudo cambiar el estado del usuario.')
        });
      }
    });
  }

  cerrarFormulario() {
    this.mostrarForm = false;
    this.usuarioForm.reset();
    this.editando = false;
    this.usuarioSeleccionadoId = null;
  }

  obtenerRolNombre(rolId: number) {
    switch (rolId) {
      case 1: return 'Administrador';
      case 2: return 'Profesor';
      case 3: return 'Estudiante';
      default: return 'Desconocido';
    }
  }

  rolSeverity(rolId: number): 'danger' | 'warn' | 'info' | 'secondary' {
    switch (rolId) {
      case 1: return 'danger';   // Administrador
      case 2: return 'warn';     // Profesor
      case 3: return 'info';     // Estudiante
      default: return 'secondary';
    }
  }
}
