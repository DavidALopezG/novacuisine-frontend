import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { EstudiantesService } from '../../../../services/estudiantes/estudiantes.service';
import { SpinnerComponent } from '../../../../shared/spinner/spinner.component';

import { CardModule } from 'primeng/card';
import { TagModule } from 'primeng/tag';
import { AvatarModule } from 'primeng/avatar';
import { ToolbarModule } from 'primeng/toolbar';
import { MessageModule } from 'primeng/message';
import { ProgressBarModule } from 'primeng/progressbar';
import { DividerModule } from 'primeng/divider';

@Component({
  selector: 'app-perfil-estd',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    SpinnerComponent,
    CardModule,
    TagModule,
    AvatarModule,
    ToolbarModule,
    MessageModule,
    ProgressBarModule,
    DividerModule,
  ],
  templateUrl: './perfil-estd.component.html',
  styleUrl: './perfil-estd.component.css'
})
export class PerfilEstdComponent implements OnInit {

  perfil: any = null;
  progresoPorAsignatura: any[] = [];
  avanceMalla: any = null;
  resumenAcademico: { total_recetas: number; recetas_aprobadas: number; porcentaje_avance: number } | null = null;

  loading = true;
  error: string | null = null;

  constructor(private estudiantesService: EstudiantesService) { }

  ngOnInit(): void {
    this.cargarPerfil();
  }

  cargarPerfil(): void {
    this.loading = true;
    this.error = null;

    this.estudiantesService.getMiPerfil().subscribe({
      next: (data) => {
        this.perfil = data.perfil;
        this.progresoPorAsignatura = data.progresoPorAsignatura || [];
        this.avanceMalla = data.avanceMalla || null;
        this.resumenAcademico = data.resumenAcademico;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error al cargar el perfil:', err);
        this.error = 'No se pudo cargar tu perfil académico.';
        this.loading = false;
      }
    });
  }

  estadoNivelLabel(estado: string): string {
    switch (estado) {
      case 'COMPLETADO': return 'Nivel completado';
      case 'EN_CURSO': return 'En curso';
      case 'DISPONIBLE': return 'Siguiente nivel disponible';
      default: return 'Nivel futuro';
    }
  }

  estadoNivelSeverity(estado: string): 'success' | 'info' | 'warn' | 'secondary' {
    switch (estado) {
      case 'COMPLETADO': return 'success';
      case 'EN_CURSO': return 'info';
      case 'DISPONIBLE': return 'warn';
      default: return 'secondary';
    }
  }

  estadoAsignaturaSeverity(estado: string): 'success' | 'info' | 'danger' | 'secondary' {
    switch (estado) {
      case 'APROBADO': return 'success';
      case 'CURSANDO': return 'info';
      case 'REPROBADO': return 'danger';
      default: return 'secondary';
    }
  }

  estadoAsignaturaLabel(estado: string): string {
    switch (estado) {
      case 'APROBADO': return 'Aprobada';
      case 'CURSANDO': return 'Cursando';
      case 'REPROBADO': return 'Reprobada';
      default: return 'Por cursar';
    }
  }

  iconoAsignatura(estado: string, bloqueada: boolean): string {
    if (estado === 'APROBADO') return 'pi-check-circle mat-ico-aprobada';
    if (estado === 'CURSANDO') return 'pi-book mat-ico-cursando';
    if (estado === 'REPROBADO') return 'pi-times-circle mat-ico-reprobada';
    if (bloqueada) return 'pi-lock mat-ico-bloqueada';
    return 'pi-clock mat-ico-pendiente';
  }
}
