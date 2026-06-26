// src/app/app.routes.ts

import { Routes } from '@angular/router';

export const routes: Routes = [

  // ── Ruta pública del QR — /p/:token ──────────────────────────────
  // Sin layout de la app (sin navbar ni sidebar).
  // Cualquiera con el enlace puede verla, sin autenticación.
  {
    path: 'p/:token',
    loadComponent: () =>
      import('./features/pets/pages/pet-profile/pet-profile')
        .then(m => m.PetProfileComponent),
    title: 'Perfil de mascota | Huellita',
  },
   {
        path: '',
        loadComponent: () =>
          import('./features/home/pages/home/home')
            .then(m => m.Home),
        title: 'Inicio | Huellita',
      },

  // ── App principal ─────────────────────────────────────────────────
  {
    path: '',
    loadComponent: () =>
      import('./shared/components/layout/layout')
        .then(m => m.Layout),
    children: [
      {
        path: 'adopciones',
        loadComponent: () =>
          import('./features/adoption/pages/adoption-list/adoption-list')
            .then(m => m.AdoptionList),
        title: 'Adopciones | Huellita',
      },
      {
        path: 'mascotas-perdidas',
        loadComponent: () =>
          import('./features/lost-pets/pages/lost-list/lost-list')
            .then(m => m.LostList),
        title: 'Mascotas perdidas | Huellita',
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/pages/dashboard/dashboard')
            .then(m => m.Dashboard),
        title: 'Mi panel | Huellita',
      },
      {
        path: 'mascotas/:id',
        loadComponent: () =>
          import('./features/pets/pages/pet-profile/pet-profile')
            .then(m => m.PetProfileComponent),
        title: 'Mi mascota | Huellita',
      },
    ],
  },

  // ── Fallback ──────────────────────────────────────────────────────
  {
    path: '**',
    redirectTo: '',
  },
];