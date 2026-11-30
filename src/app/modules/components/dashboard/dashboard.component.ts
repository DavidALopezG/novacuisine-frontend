import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit, OnDestroy {
  userRole: number | null = null; 
  nombreCompleto: string = '';
  inicial: string = 'U';
  rolNombre: string = 'Usuario';
  menuAbierto: boolean = false;
  private navSub?: Subscription;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {
    this.navSub = this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => {
        this.menuAbierto = false;
      });
  }

  ngOnDestroy(): void {
    this.navSub?.unsubscribe();
  }

  toggleMenu(): void {
    this.menuAbierto = !this.menuAbierto;
  }

  cerrarMenu(): void {
    this.menuAbierto = false;
  }

  ngOnInit(): void {
    this.userRole = this.authService.getRoleFromToken();
    this.nombreCompleto = localStorage.getItem('nombre_completo') || 'Usuario';
    this.inicial = this.nombreCompleto.trim().charAt(0).toUpperCase() || 'U';

    if (this.userRole === 1) {
      this.rolNombre = 'Administrador';
    } else if (this.userRole === 2) {
      this.rolNombre = 'Docente';
    } else if (this.userRole === 3) {
      this.rolNombre = 'Estudiante';
    } else {
      this.rolNombre = 'Usuario';
    }
  }

  isAdmin(): boolean {
    return this.userRole === 1;
  }

  isDocente(): boolean {
    return this.userRole === 2;
  }

  // Nuevo método para estudiantes
  isEstudiante(): boolean {
    return this.userRole === 3; 
  }

  logout(): void {
    localStorage.removeItem('token'); 
    localStorage.removeItem('nombre_completo');
    localStorage.removeItem('user_role');
    this.router.navigate(['/login']);
  }
}