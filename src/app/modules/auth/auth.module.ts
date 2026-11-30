import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms'; // [OK] Asegúrate de importar esto
import { LoginComponent } from './login/login.component';


@NgModule({
  declarations: [
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule, // [OK] FALTABA ESTA LÍNEA - Agrégalo aquí
    LoginComponent // [OK] Importing the standalone component here
  ],
  exports: [
  ]
})
export class AuthModule { }
