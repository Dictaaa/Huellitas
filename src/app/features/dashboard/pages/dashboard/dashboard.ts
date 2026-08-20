// src/app/features/dashboard/pages/dashboard/dashboard.ts
// Este es el SHELL — solo contiene topbar, sidebar y router-outlet
// El contenido de cada página va en los componentes hijos

import { Component, signal, inject, HostListener } from '@angular/core';
import { CommonModule }  from '@angular/common';
import { RouterModule }  from '@angular/router';
import { AuthService }   from '../../../../core/services/auth.service';

@Component({
  selector:    'app-dashboard',
  standalone:  true,
  imports:     [CommonModule, RouterModule],
  templateUrl: './dashboard.html',
  styleUrl:    './dashboard.scss',
})
export class Dashboard {

  auth          = inject(AuthService);
  sidebarOpen   = signal(window.innerWidth >= 768);
  isMobile      = signal(window.innerWidth < 768);
  dropdownOpen  = signal(false);

  @HostListener('window:resize')
  onResize(): void {
    const mobile = window.innerWidth < 768;
    this.isMobile.set(mobile);
    if (!mobile) this.sidebarOpen.set(true);
  }

  toggleSidebar(): void { this.sidebarOpen.update(v => !v); }
  closeDropdown(): void { this.dropdownOpen.set(false); }

  get initials(): string {
    const u = this.auth.currentUser();
    if (!u) return '?';
    return `${u.first_name[0]}${u.last_name[0]}`.toUpperCase();
  }

  get userName(): string {
    const u = this.auth.currentUser();
    return u ? `${u.first_name} ${u.last_name}` : '';
  }

  get userEmail(): string {
    return this.auth.currentUser()?.email ?? '';
  }

  logout(): void {
    this.closeDropdown();
    this.auth.logout();
  }

  navItems = [
    { label: 'Mi panel',          path: '/dashboard',                   icon: '🏠' },
    { label: 'Mis mascotas',      path: '/dashboard/mascotas',          icon: '🐾' },
    { label: 'Adopciones',        path: '/dashboard/adopciones',        icon: '❤️' },
    { label: 'Mascotas perdidas', path: '/dashboard/mascotas-perdidas', icon: '🔍' },
    { label: 'Mi plan',           path: '/dashboard/plan',   icon: '💳' },
    { label: 'Mi perfil',         path: '/dashboard/perfil',            icon: '👤' },
  ];
}