// src/app/app.routes.ts
import { Routes } from '@angular/router';

export const routes: Routes = [

  // ── Público ───────────────────────────────────────────
  {
  path: 'terminos',
  loadComponent: () =>
    import('./features/legal/pages/terminos/terminos/terminos')
      .then(m => m.Terminos),
  title: 'Términos y Condiciones | Huellita',
},
{
  path: 'politica-privacidad',
  loadComponent: () =>
    import('./features/legal/pages/privacidad/privacidad/privacidad')
      .then(m => m.Privacidad),
  title: 'Política de Privacidad | Huellita',
},

  // ── QR público ───────────────────────────────────────────
  {
    path: 'p/:token',
    loadComponent: () =>
      import('./features/pets/pages/pet-profile/pet-profile')
        .then(m => m.PetProfileComponent),
    title: 'Perfil de mascota | Huellita',
  },

  // ── Auth ─────────────────────────────────────────────────
  {
    path: 'registro',
    loadComponent: () =>
      import('./features/auth/pages/register/register')
        .then(m => m.Register),
    title: 'Crear cuenta | Huellita',
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/pages/login/login')
        .then(m => m.Login),
    title: 'Iniciar sesión | Huellita',
  },

  // ── Planes (sin layout, flujo post-registro) ─────────────
  {
    path: 'planes',
    loadComponent: () =>
      import('./features/planes/pages/planes/planes')
        .then(m => m.Planes),
    title: 'Elige tu plan | Huellita',
  },

  // ── Home ─────────────────────────────────────────────────
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./features/home/pages/home/home')
        .then(m => m.Home),
    title: 'Inicio | Huellita',
  },

  // ── Adopciones pública (sin layout especial) ─────────────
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

  // ── Dashboard (shell con topbar + sidebar) ───────────────
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./features/dashboard/pages/dashboard/dashboard')
        .then(m => m.Dashboard),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./features/dashboard/pages/dashboard/dashboard-home/dashboard-home')
            .then(m => m.DashboardHome),
        title: 'Mi panel | Huellita',
      },
      {
        path: 'mascotas',
        loadComponent: () =>
          import('./features/dashboard/pages/pets/pets')
            .then(m => m.Pets),
        title: 'Mis mascotas | Huellita',
      },
      {
        path: 'mascotas/:id',
        loadComponent: () =>
          import('./features/dashboard/pages/pet-detail/pet-detail')
            .then(m => m.PetDetail),
        title: 'Mi mascota | Huellita',
      },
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
        path: 'perfil',
        loadComponent: () =>
          import('./features/dashboard/pages/profile/profile')
            .then(m => m.Profile),
        title: 'Mi perfil | Huellita',
      },
      {
        path: 'plan',
        loadComponent: () =>
          import('./features/dashboard/pages/plan/dashboard-plan')
            .then(m => m.DashboardPlan),
        title: 'Mi plan | Huellita',
      },
    ],
  },

  // ── Panel Admin (lazy, guard incluido en adminRoutes) ────
  {
    path: 'admin',
    loadChildren: () =>
      import('./features/admin/admin.routes')
        .then(m => m.adminRoutes),
  },

  // ── Fallback ──────────────────────────────────────────────
  { path: '**', redirectTo: '' },
];