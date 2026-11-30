// src/app/guards/auth.guard.ts
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

export const authGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  const token  = localStorage.getItem('token');

  if (!token) {
    router.navigate(['/login']);
    return false;
  }

  // Verificar que el token no haya expirado y que el rol esté autorizado para la ruta
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const expirado = payload.exp && (payload.exp * 1000) < Date.now();

    if (expirado) {
      console.warn('[WARN] Token expirado. Redirigiendo al login...');
      localStorage.removeItem('token');
      localStorage.removeItem('nombre_completo');
      localStorage.removeItem('user_role');
      router.navigate(['/login']);
      return false;
    }

    const rolesPermitidos = route.data?.['roles'] as number[] | undefined;
    const rolUsuario = Number(payload.rol || localStorage.getItem('user_role'));
    if (Array.isArray(rolesPermitidos) && rolesPermitidos.length > 0 && !rolesPermitidos.includes(rolUsuario)) {
      router.navigate(['/dashboard/inicio']);
      return false;
    }
  } catch {
    localStorage.removeItem('token');
    localStorage.removeItem('nombre_completo');
    localStorage.removeItem('user_role');
    router.navigate(['/login']);
    return false;
  }

  return true;
};
