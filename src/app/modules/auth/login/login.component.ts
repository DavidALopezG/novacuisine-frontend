import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { AuthService } from '../../../services/auth.service';
import { NotificacionService } from '../../../services/notificacion/notificacion.service';
import { Router, RouterModule } from '@angular/router';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent implements OnInit {
  isRightPanelActive = false;
  vistaPanelDerecho: 'recuperar' | 'info' = 'recuperar';
  pasoRecuperacion: 1 | 2 | 3 = 1;

  mostrarContrasena = false;
  mostrarNuevaContrasena = false;
  mostrarConfirmarContrasena = false;

  cargando = false;
  cargandoRecuperacion = false;

  emailRecuperacion = '';
  codigoVerificado = '';
  codigoSimulado: string | null = null;

  loginForm: FormGroup;
  solicitarForm: FormGroup;
  verificarForm: FormGroup;
  restablecerForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private notif: NotificacionService,
    private router: Router
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      contrasena: ['', [Validators.required]],
    });

    this.solicitarForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
    });

    this.verificarForm = this.fb.group({
      codigo: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
    });

    this.restablecerForm = this.fb.group({
      nuevaContrasena: [
        '',
        [
          Validators.required,
          Validators.minLength(8),
          Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d).{8,72}$/)
        ]
      ],
      confirmarContrasena: ['', [Validators.required]],
    });
  }

  ngOnInit(): void {}

  togglePanel(isRightActive: boolean, vista: 'recuperar' | 'info' = 'recuperar'): void {
    this.isRightPanelActive = isRightActive;
    if (isRightActive) {
      this.vistaPanelDerecho = vista;
      const emailLogin = this.loginForm.get('email')?.value;
      if (emailLogin && !this.solicitarForm.get('email')?.value) {
        this.solicitarForm.patchValue({ email: emailLogin });
      }
    }
  }

  cambiarVistaPanel(vista: 'recuperar' | 'info'): void {
    this.vistaPanelDerecho = vista;
  }

  toggleMostrarContrasena(): void {
    this.mostrarContrasena = !this.mostrarContrasena;
  }

  toggleMostrarNuevaContrasena(): void {
    this.mostrarNuevaContrasena = !this.mostrarNuevaContrasena;
  }

  toggleMostrarConfirmarContrasena(): void {
    this.mostrarConfirmarContrasena = !this.mostrarConfirmarContrasena;
  }

  get contrasenasNoCoinciden(): boolean {
    const nueva = this.restablecerForm.get('nuevaContrasena')?.value;
    const confirmar = this.restablecerForm.get('confirmarContrasena')?.value;
    return Boolean(confirmar && nueva !== confirmar);
  }

  onSolicitarCodigo(): void {
    if (this.solicitarForm.invalid) {
      this.solicitarForm.markAllAsTouched();
      return;
    }
    if (this.cargandoRecuperacion) return;

    this.cargandoRecuperacion = true;
    const email = String(this.solicitarForm.value.email || '').trim().toLowerCase();

    this.authService.solicitarCodigoRecuperacion(email).subscribe({
      next: (res) => {
        this.cargandoRecuperacion = false;
        this.emailRecuperacion = email;
        this.codigoSimulado = res.codigo_simulado || null;
        this.verificarForm.reset();
        this.pasoRecuperacion = 2;
        this.notif.exito(res.message || 'Código enviado a tu correo electrónico.');
      },
      error: (err) => {
        this.cargandoRecuperacion = false;
        this.notif.error(err.error?.error || 'No se pudo enviar el código de recuperación.');
      }
    });
  }

  irPasoYaTengoCodigo(): void {
    if (this.solicitarForm.invalid) {
      this.solicitarForm.markAllAsTouched();
      this.notif.advertencia('Primero ingresa tu correo electrónico registrado.');
      return;
    }
    this.emailRecuperacion = String(this.solicitarForm.value.email || '').trim().toLowerCase();
    this.pasoRecuperacion = 2;
  }

  reenviarCodigo(): void {
    if (!this.emailRecuperacion || this.cargandoRecuperacion) return;
    this.solicitarForm.patchValue({ email: this.emailRecuperacion });
    this.onSolicitarCodigo();
  }

  usarCodigoSimulado(): void {
    if (!this.codigoSimulado) return;
    this.verificarForm.patchValue({ codigo: this.codigoSimulado });
  }

  volverPasoCorreo(): void {
    this.pasoRecuperacion = 1;
    this.codigoSimulado = null;
    this.verificarForm.reset();
  }

  onVerificarCodigo(): void {
    if (this.verificarForm.invalid) {
      this.verificarForm.markAllAsTouched();
      return;
    }
    if (this.cargandoRecuperacion) return;

    this.cargandoRecuperacion = true;
    const codigo = String(this.verificarForm.value.codigo || '').trim();

    this.authService.verificarCodigoRecuperacion(this.emailRecuperacion, codigo).subscribe({
      next: (res) => {
        this.cargandoRecuperacion = false;
        this.codigoVerificado = codigo;
        this.restablecerForm.reset();
        this.pasoRecuperacion = 3;
        this.notif.exito(res.message || 'Código verificado correctamente.');
      },
      error: (err) => {
        this.cargandoRecuperacion = false;
        this.notif.error(err.error?.error || 'El código ingresado no es válido.');
      }
    });
  }

  onRestablecerContrasena(): void {
    if (this.restablecerForm.invalid || this.contrasenasNoCoinciden) {
      this.restablecerForm.markAllAsTouched();
      return;
    }
    if (this.cargandoRecuperacion) return;

    this.cargandoRecuperacion = true;
    const { nuevaContrasena } = this.restablecerForm.value;

    this.authService.restablecerContrasena(
      this.emailRecuperacion,
      this.codigoVerificado,
      nuevaContrasena
    ).subscribe({
      next: (res) => {
        this.cargandoRecuperacion = false;
        this.notif.exito(res.message || 'Contraseña actualizada correctamente.');
        const emailActualizado = this.emailRecuperacion;
        this.reiniciarRecuperacion();
        this.loginForm.patchValue({ email: emailActualizado, contrasena: '' });
        this.togglePanel(false);
      },
      error: (err) => {
        this.cargandoRecuperacion = false;
        this.notif.error(err.error?.error || 'Error al actualizar la contraseña.');
      }
    });
  }

  reiniciarRecuperacion(): void {
    this.pasoRecuperacion = 1;
    this.emailRecuperacion = '';
    this.codigoVerificado = '';
    this.codigoSimulado = null;
    this.solicitarForm.reset();
    this.verificarForm.reset();
    this.restablecerForm.reset();
  }

  onLogin(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    if (this.cargando) return;

    this.cargando = true;
    const { email, contrasena } = this.loginForm.value;
    this.authService.login(email, contrasena).subscribe({
      next: (res) => {
        this.cargando = false;
        this.notif.exito('Inicio de sesión exitoso');
        localStorage.setItem('token', res.token);
        const nombreCompleto = res.nombre_completo || res.usuario?.nombre || res.usuario?.nombre_completo || '';
        localStorage.setItem('nombre_completo', nombreCompleto);

        const userRole = this.authService.getRoleFromToken();
        if (userRole !== null) {
          localStorage.setItem('user_role', String(userRole));
        }

        this.router.navigate(['/dashboard/inicio']);
      },
      error: (err) => {
        this.cargando = false;
        console.error('[ERROR] Error en login:', err);
        this.notif.error(err.error?.error || 'Error al iniciar sesión');
      }
    });
  }
}
