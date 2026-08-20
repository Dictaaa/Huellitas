// src/app/features/dashboard/components/sidebar/sidebar.ts
import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule }   from '@angular/common';
import { RouterModule }   from '@angular/router';

export interface NavItem {
  label: string;
  path:  string;
  icon:  string;
  badge?: number;
}

@Component({
  selector:    'app-sidebar',
  standalone:  true,
  imports:     [CommonModule, RouterModule],
  templateUrl: './sidebar.html',
  styleUrl:    './sidebar.scss',
})
export class Sidebar {

  @Input()  open = true;
  @Output() linkClicked = new EventEmitter<void>();

  navItems: NavItem[] = [
    { label: 'Mi panel',          path: '/dashboard',                  icon: '🏠' },
    { label: 'Mis mascotas',      path: '/dashboard/mascotas',         icon: '🐾' },
    { label: 'Adopciones',        path: '/dashboard/adopciones',       icon: '❤️' },
    { label: 'Mascotas perdidas', path: '/dashboard/mascotas-perdidas',icon: '🔍' },
    { label: 'Mi perfil',         path: '/dashboard/perfil',           icon: '👤' },
  ];

  onLinkClick(): void {
    this.linkClicked.emit();
  }
}