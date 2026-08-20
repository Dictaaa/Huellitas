// src/app/features/legal/pages/privacidad/privacidad.ts
import { Component as Comp2 } from '@angular/core';
import { CommonModule as CM2 } from '@angular/common';
import { RouterModule as RM2 } from '@angular/router';
 
@Comp2({
  selector:    'app-privacidad',
  standalone:  true,
  imports:     [CM2, RM2],
  templateUrl: './privacidad.html',
  styleUrl:    './privacidad.scss',
})
export class Privacidad {
  lastUpdate  = '1 de agosto de 2025';
  currentYear = new Date().getFullYear();
  print()     { window.print(); }
}