// src/app/features/admin/layout/admin-shell.ts
import { Component, signal, inject, HostListener } from '@angular/core';
import { CommonModule }  from '@angular/common';
import { RouterModule }  from '@angular/router';
import { AuthService }   from '../../../../core/services/auth.service';

@Component({
  selector:    'app-admin-shell',
  standalone:  true,
  imports:     [CommonModule, RouterModule],
  templateUrl: './admin.html',
  styleUrl:    './admin.scss',
})
export class Admin {

  auth         = inject(AuthService);
  sidebarOpen  = signal(window.innerWidth >= 768);
  isMobile     = signal(window.innerWidth < 768);
  dropdownOpen = signal(false);

  @HostListener('window:resize')
  onResize(): void {
    this.isMobile.set(window.innerWidth < 768);
    if (!this.isMobile()) this.sidebarOpen.set(true);
  }

  toggleSidebar(): void { this.sidebarOpen.update(v => !v); }

  get initials(): string {
    const u = this.auth.currentUser();
    if (!u) return 'A';
    return `${u.first_name[0]}${u.last_name[0]}`.toUpperCase();
  }

  get userName(): string {
    const u = this.auth.currentUser();
    return u ? `${u.first_name} ${u.last_name}` : '';
  }

  get roleName(): string {
    return this.auth.currentUser()?.role?.name ?? 'admin';
  }

  logout(): void {
    this.dropdownOpen.set(false);
    this.auth.logout();
  }

  navItems = [
    { label: 'Dashboard',         path: '/admin',                  icon: '📊', exact: true  },
    { label: 'Mascotas',          path: '/admin/mascotas',         icon: '🐾', exact: false },
    { label: 'Placas QR',         path: '/admin/placas',           icon: '🏷️', exact: false },
    { label: 'Mascotas sin placa',path: '/admin/sin-placa',        icon: '🐾', exact: false },
    { label: 'Usuarios',          path: '/admin/usuarios',         icon: '👥', exact: false },
    { label: 'Suscripciones',     path: '/admin/suscripciones',    icon: '💳', exact: false },
    { label: 'Configuración',     path: '/admin/configuracion',    icon: '⚙️', exact: false },
  ];
}