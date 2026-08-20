// src/app/features/dashboard/components/topbar/topbar.ts
import { Component, Input, Output, EventEmitter, inject, signal } from '@angular/core';
import { CommonModule }         from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { AuthService }          from '../../../core/services/auth.service';

@Component({
  selector:    'app-topbar',
  standalone:  true,
  imports:     [CommonModule, RouterModule],
  templateUrl: './topbar.html',
  styleUrl:    './topbar.scss',
})
export class Topbar {

  @Input()  sidebarOpen = true;
  @Output() toggleSidebar = new EventEmitter<void>();

  auth    = inject(AuthService);
  router  = inject(Router);

  dropdownOpen = signal(false);

  get userInitials(): string {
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

  toggleDropdown(): void { this.dropdownOpen.update(v => !v); }

  closeDropdown(): void { this.dropdownOpen.set(false); }

  goToProfile(): void {
    this.closeDropdown();
    this.router.navigate(['/dashboard/perfil']);
  }

  logout(): void {
    this.closeDropdown();
    this.auth.logout();
  }
}