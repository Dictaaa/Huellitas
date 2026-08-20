// src/app/core/guards/admin.guard.ts
import { inject }       from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService }  from '../services/auth.service';

export const adminGuard: CanActivateFn = () => {
  const auth   = inject(AuthService);
  const router = inject(Router);

  if (!auth.isLoggedIn()) {
    router.navigate(['/admin/login']);
    return false;
  }

  const role = auth.currentUser()?.role?.name;
  if (role === 'admin' || role === 'super_admin') return true;

  router.navigate(['/']);
  return false;
};