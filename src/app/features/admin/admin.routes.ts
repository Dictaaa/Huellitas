// src/app/features/admin/admin.routes.ts
import { Routes } from '@angular/router';
import { adminGuard } from '../../core/guards/admin.guard';

export const adminRoutes: Routes = [
    {
        path: '',
        canActivate: [adminGuard],
        loadComponent: () =>
            import('./pages/admin/admin')
                .then(m => m.Admin),
        children: [
            {
                path: '',
                pathMatch: 'full',
                loadComponent: () =>
                    import('./pages/dashboard/admin-dashboard/admin-dashboard')
                        .then(m => m.AdminDashboard),
                title: 'Panel Admin | Huellita',
            },
            {
                path: 'mascotas',
                loadComponent: () =>
                    import('./pages/mascotas/admin-mascotas/admin-mascotas')
                        .then(m => m.AdminMascotas),
                title: 'Mascotas | Admin Huellita',
            },
            {
                path: 'placas',
                loadComponent: () =>
                    import('./pages/placas/admin-placas/admin-placas')
                        .then(m => m.AdminPlacas),
                title: 'Placas QR | Admin Huellita',
            },
            {
                path: 'sin-placa',
                loadComponent: () =>
                    import('./pages/sin-placa/admin-sin-placa/admin-sin-placa')
                        .then(m => m.AdminSinPlaca),
                title: 'Sin placa | Admin Huellita',
            },
            {
                path: 'usuarios',
                loadComponent: () =>
                    import('./pages/usuarios/admin-usuarios/admin-usuarios')
                        .then(m => m.AdminUsuarios),
                title: 'Usuarios | Admin Huellita',
            },
            {
                path: 'suscripciones',
                loadComponent: () =>
                    import('./pages/suscripciones/admin-suscripciones/admin-suscripciones')
                        .then(m => m.AdminSuscripciones),
                title: 'Suscripciones | Admin Huellita',
            },
            {
                path: 'configuracion',
                loadComponent: () =>
                    import('./pages/config/admin-config/admin-config').then(m => m.AdminConfig),
                title: 'Configuración | Admin',
            }
        ],
    },
];