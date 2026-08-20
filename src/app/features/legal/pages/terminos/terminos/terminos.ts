// src/app/features/legal/pages/terminos/terminos.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
 
@Component({
  selector:    'app-terminos',
  standalone:  true,
  imports:     [CommonModule, RouterModule],
  templateUrl: './terminos.html',
  styleUrl:    './terminos.scss',
})
export class Terminos {
  lastUpdate   = '1 de agosto de 2025';
  currentYear  = new Date().getFullYear();
  print()      { window.print(); }
}