// src/app/features/pets/pages/pet-profile/pet-profile.ts

import {
  Component, OnInit, inject, signal, computed
} from '@angular/core';
import { CommonModule }   from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { switchMap, catchError, of } from 'rxjs';

import { PetService }       from '../../../../core/services/pet.service';
import { Pet }              from '../../../../core/models/pet.model';
import { PetCard } from '../../../../shared/components/pet-card/pet-card';
import { QrCard }  from '../../../../shared/components/qr-card/qr-card';

type PageState = 'loading' | 'success' | 'not-found' | 'error';

@Component({
  selector:    'app-pet-profile',
  standalone:  true,
  imports:     [CommonModule, PetCard, QrCard],
  templateUrl: './pet-profile.html',
  styleUrl:    './pet-profile.scss',
})
export class PetProfileComponent implements OnInit {

  private route      = inject(ActivatedRoute);
  private petService = inject(PetService);

  state = signal<PageState>('loading');
  pet   = signal<Pet | null>(null);

  isLost   = computed(() => this.pet()?.isLost ?? false);
  petName  = computed(() => this.pet()?.name   ?? '');
  petEmoji = computed(() => this.pet()?.emoji  ?? '🐾');
  petColor = computed(() => this.pet()?.color  ?? '#FF9933');

  /** ¿Viene del QR (/p/:token) o del panel (/mascotas/:id)? */
  get isPublicView(): boolean {
    return this.route.snapshot.paramMap.has('token');
  }

  /** URL de WhatsApp lista para usar en [href] */
  get whatsappUrl(): string {
    const p = this.pet();
    if (!p) return '#';
    const text = encodeURIComponent(
      `Hola, encontré a ${p.name} 🐾. Vi su perfil en Huellita: ${window.location.href}`
    );
    return `https://wa.me/${p.owner.phone}?text=${text}`;
  }

  /** URL de llamada */
  get callUrl(): string {
    return `tel:+${this.pet()?.owner.phone ?? ''}`;
  }

  ngOnInit(): void {
    const paramKey = this.isPublicView ? 'token' : 'id';

    this.route.paramMap.pipe(
      switchMap(params => {
        const value = params.get(paramKey) ?? '';
        this.state.set('loading');

        if (this.isPublicView) {
          this.petService.registerScan(value);
        }

        return this.petService.getByToken(value).pipe(
          catchError(err => {
            this.state.set(err?.status === 404 ? 'not-found' : 'error');
            return of(null);
          })
        );
      })
    ).subscribe(pet => {
      if (pet) {
        this.pet.set(pet);
        this.state.set('success');
        document.title = `${pet.name} · Huellita`;
      }
    });
  }
}