// src/app/shared/components/pet-card/pet-card.ts

import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Pet }          from '../../../core/models/pet.model';

/**
 * Tarjeta reutilizable de mascota.
 * Modos:
 *   - 'adoption' : muestra badge de adopción, oculta datos del dueño
 *   - 'lost'     : muestra alerta de pérdida y zona
 *   - 'owned'    : muestra QR link y opciones de gestión
 *   - 'public'   : vista mínima post-escaneo (sin acciones de gestión)
 */
export type PetCardMode = 'adoption' | 'lost' | 'owned' | 'public';

@Component({
  selector:    'app-pet-card',
  standalone:  true,
  imports:     [CommonModule, RouterModule],
  templateUrl: './pet-card.html',
  styleUrls:   ['./pet-card.scss'],
})
export class PetCard {
  @Input() pet!:  Pet;
  @Input() mode: PetCardMode = 'public';

  @Output() adopt   = new EventEmitter<Pet>();
  @Output() contact = new EventEmitter<Pet>();
  @Output() edit    = new EventEmitter<Pet>();

  get isAdoption(): boolean { return this.mode === 'adoption'; }
  get isLost():     boolean { return this.mode === 'lost' || this.pet?.isLost; }
  get isOwned():    boolean { return this.mode === 'owned'; }

  get whatsappUrl(): string {
    const msg = encodeURIComponent(
      `Hola, encontré a ${this.pet.name}. Lo vi en Huellita: ${window.location.origin}/p/${this.pet.token}`
    );
    return `https://wa.me/${this.pet.owner.phone}?text=${msg}`;
  }

  get callUrl(): string {
    return `tel:+${this.pet.owner.phone}`;
  }
}