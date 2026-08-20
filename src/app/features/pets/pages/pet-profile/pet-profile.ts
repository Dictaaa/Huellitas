// src/app/features/pets/pages/pet-profile/pet-profile.ts
import {
  Component, OnInit, inject, signal
} from '@angular/core';
import { CommonModule }   from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import {
  PublicPetService, PublicProfile
} from '../../../../core/services/public-pet.service';

type PageState = 'loading' | 'success' | 'not-found' | 'error';
type FoundStep = 'idle' | 'form' | 'sent';

@Component({
  selector:    'app-pet-profile',
  standalone:  true,
  imports:     [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './pet-profile.html',
  styleUrl:    './pet-profile.scss',
})
export class PetProfileComponent implements OnInit {

  private route      = inject(ActivatedRoute);
  private petService = inject(PublicPetService);
  private fb         = inject(FormBuilder);

  state      = signal<PageState>('loading');
  profile    = signal<PublicProfile | null>(null);
  code       = signal('');

  /* ── Modal "Encontré esta mascota" ── */
  foundStep    = signal<FoundStep>('idle');
  sendingFound = signal(false);
  foundError   = signal<string | null>(null);
  foundForm!:  FormGroup;

  get isLost(): boolean { return this.profile()?.is_lost ?? false; }

  get severityColor(): (s: string) => string {
    return (s: string) => {
      const map: Record<string, string> = {
        low:      '#32B5BC',
        medium:   '#FF9933',
        high:     '#D97700',
        critical: '#D9534F',
      };
      return map[s] ?? '#8A8078';
    };
  }

  ngOnInit(): void {
    this.foundForm = this.fb.group({
      finder_name:    [''],
      finder_phone:   ['', [Validators.pattern(/^[0-9]{10}$/)]],
      finder_message: [''],
      found_location: [''],
    });

    const token = this.route.snapshot.paramMap.get('token') ?? '';
    this.code.set(token);
    this.loadProfile(token);
  }

  public loadProfile(code: string): void {
    this.state.set('loading');

    this.petService.getProfile(code).subscribe({
      next: res => {
        this.profile.set(res.data);
        this.state.set('success');

        if (res.data.name) {
          document.title = `${res.data.name} · Huellita`;
        }
      },
      error: err => {
        this.state.set(err?.status === 404 ? 'not-found' : 'error');
      },
    });
  }

  /* ── WhatsApp ── */
  openWhatsApp(): void {
    const url = this.profile()?.whatsapp_url;
    if (url) window.open(url, '_blank');
  }

  /* ── Llamar ── */
  call(): void {
    const phone = this.profile()?.owner_phone;
    if (phone) window.location.href = `tel:+${phone}`;
  }

  /* ── Formulario "encontré" ── */
  openFoundForm(): void  { this.foundStep.set('form'); }
  closeFoundForm(): void { this.foundStep.set('idle'); }

  submitFound(): void {
    this.sendingFound.set(true);
    this.foundError.set(null);

    this.petService.reportFound(this.code(), this.foundForm.value).subscribe({
      next: () => {
        this.sendingFound.set(false);
        this.foundStep.set('sent');
      },
      error: err => {
        this.sendingFound.set(false);
        this.foundError.set(err?.error?.message || 'Error al enviar. Intenta de nuevo.');
      },
    });
  }

  getPetEmoji(species?: string): string {
  const s = species?.toLowerCase() ?? '';
  if (s.includes('gato'))   return '🐈';
  if (s.includes('conejo')) return '🐇';
  if (s.includes('ave'))    return '🦜';
  return '🐕';
}
}