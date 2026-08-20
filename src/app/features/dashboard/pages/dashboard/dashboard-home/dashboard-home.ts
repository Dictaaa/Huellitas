// src/app/features/dashboard/pages/dashboard/dashboard-home.ts
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule }  from '@angular/common';
import { RouterModule }  from '@angular/router';
import { HttpClient }    from '@angular/common/http';
import { AuthService }   from '../../../../../core/services/auth.service';
import { API }           from '../../../../../core/services/api.endpoints';

interface Pet {
  id:        number;
  name:      string;
  species?:  { name: string };
  breed?:    { name: string };
  status_id: number;
  tag?:      { public_code: string };
}

@Component({
  selector:    'app-dashboard-home',
  standalone:  true,
  imports:     [CommonModule, RouterModule],
  templateUrl: './dashboard-home.html',
  styleUrl:    './dashboard-home.scss',
})
export class DashboardHome implements OnInit {

  auth = inject(AuthService);
  http = inject(HttpClient);

  pets    = signal<Pet[]>([]);
  loading = signal(true);

  get userName(): string { return this.auth.currentUser()?.first_name ?? 'Usuario'; }

  get greeting(): string {
    const h = new Date().getHours();
    if (h < 12) return 'Buenos días';
    if (h < 18) return 'Buenas tardes';
    return 'Buenas noches';
  }

  ngOnInit(): void {
    this.http.get<{ data: Pet[] }>(API.PETS.LIST).subscribe({
      next:  res => { this.pets.set(res.data); this.loading.set(false); },
      error: ()  => this.loading.set(false),
    });
  }

  getPetEmoji(pet: Pet): string {
    const s = pet.species?.name?.toLowerCase() ?? '';
    if (s.includes('gato'))   return '🐈';
    if (s.includes('conejo')) return '🐇';
    if (s.includes('ave'))    return '🦜';
    return '🐕';
  }
}