// src/app/app.routes.ts

import { Routes } from '@angular/router';
import { LoginComponent } from './modules/auth/login/login.component';
import { DashboardComponent } from './modules/components/dashboard/dashboard.component';
import { CobrosGestionComponent } from './modules/components/cobros/cobros-gestion/cobros-gestion.component';
import { InicioGeneralComponent } from './modules/inicio/inicio-general/inicio-general.component';
import { UsuariosComponent } from './modules/components/usuarios/usuarios-form/usuarios-form.component';
import { EstudiantesComponent } from './modules/components/estudiantes/estudiantes/estudiantes.component';
import { ReportesComponent } from './modules/components/reportes/reportes.component';
import { MisRecetasEstdComponent } from './modules/components/estudiantes/mis-recetas-estd/mis-recetas-estd.component';
import {PerfilEstdComponent} from './modules/components/estudiantes/perfil-estd/perfil-estd.component';
import { EstadoCuentaEstudianteComponent } from './modules/components/estudiantes/estado-cuenta-estudiante/estado-cuenta-estudiante.component';
import { HorarioClaseComponent } from './modules/components/estudiantes/horario-clase/horario-clase.component';
// Importa el componente para Docentes cuando exista
 import { MisGruposComponent } from './modules/components/docente/mis-grupos/mis-grupos.component';
 import { RecetarioMaestroComponent } from './modules/components/docente/recetario-maestro/recetario-maestro.component';
 import { PerfilDocenteComponent } from './modules/components/docente/perfil-docente/perfil-docente.component';
import { TitulacionesComponent } from './modules/components/titulaciones/titulaciones.component';
import { ParametrosComponent } from './modules/components/parametros/parametros.component';
import { GestionHorariosComponent } from './modules/components/docente/gestion-horarios/gestion-horarios.component';
import { LandingComponent } from './modules/landing/landing.component';
import { PortalAdminComponent } from './modules/components/portal-admin/portal-admin.component';
import { authGuard } from './guards/auth.guard';
import { noAuthGuard } from './guards/no-auth.guard';
export const routes: Routes = [
  { path: '', component: LandingComponent, pathMatch: 'full' },
  { path: 'login', component: LoginComponent, canActivate: [noAuthGuard] },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    component: DashboardComponent,
    children: [
      { path: 'inicio', component: InicioGeneralComponent },
      // Rutas Admin (Rol 1)
      { path: 'cobros', component: CobrosGestionComponent, canActivate: [authGuard], data: { roles: [1] } },
      { path: 'usuarios', component: UsuariosComponent, canActivate: [authGuard], data: { roles: [1] } },
      { path: 'estudiantes', component: EstudiantesComponent, canActivate: [authGuard], data: { roles: [1] } },
      { path: 'reportes', component: ReportesComponent, canActivate: [authGuard], data: { roles: [1] } },
      { path: 'titulaciones', component: TitulacionesComponent, canActivate: [authGuard], data: { roles: [1] } },
      { path: 'asignaturas', redirectTo: 'titulaciones', pathMatch: 'full' },
      { path: 'parametros', component: ParametrosComponent, canActivate: [authGuard], data: { roles: [1] } },
      { path: 'portal-web', component: PortalAdminComponent, canActivate: [authGuard], data: { roles: [1] } },

      // Rutas Docente (Rol 2) y compartidas con Admin (Rol 1)
      { path: 'mis-grupos', component: MisGruposComponent, canActivate: [authGuard], data: { roles: [2] } },
      { path: 'recetario-maestro', component: RecetarioMaestroComponent, canActivate: [authGuard], data: { roles: [1, 2] } },
      { path: 'perfil-docente', component: PerfilDocenteComponent, canActivate: [authGuard], data: { roles: [2] } },

      // Gestión de horarios: compartida por Admin (gestiona todos) y Docente (gestiona los suyos)
      { path: 'gestion-horarios', component: GestionHorariosComponent, canActivate: [authGuard], data: { roles: [1, 2] } },

      // Rutas Estudiante (Rol 3)
      { path: 'perfil', component: PerfilEstdComponent, canActivate: [authGuard], data: { roles: [3] } },
      { path: 'mis-recetas', component: MisRecetasEstdComponent, canActivate: [authGuard], data: { roles: [3] } },
      { path: 'mi-cuenta', component: EstadoCuentaEstudianteComponent, canActivate: [authGuard], data: { roles: [3] } },
      { path: 'horarios', component: HorarioClaseComponent, canActivate: [authGuard], data: { roles: [3] } },

      { path: '', redirectTo: 'inicio', pathMatch: 'full' }
    ]
  },
  { path: '**', redirectTo: '' }
];