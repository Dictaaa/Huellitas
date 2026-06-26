// src/app/shared/components/layout/layout.ts

import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector:    'app-layout',
  standalone:  true,
  imports:     [RouterModule, CommonModule],
  templateUrl: './layout.html',
  styleUrl:    './layout.scss',
})
export class Layout {
  menuOpen = false;

  navLinks = [
    { label: 'Inicio',            path: '/'                  },
    { label: 'Adopciones',        path: '/adopciones'        },
    { label: 'Mascotas perdidas', path: '/mascotas-perdidas' },
    { label: 'Mi panel',          path: '/dashboard'         },
  ];

  toggleMenu(): void { this.menuOpen = !this.menuOpen; }
  closeMenu():  void { this.menuOpen = false; }
}