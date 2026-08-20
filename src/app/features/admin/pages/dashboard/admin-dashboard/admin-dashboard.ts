// src/app/features/admin/pages/dashboard/admin-dashboard.ts
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule }  from '@angular/common';
import { RouterModule }  from '@angular/router';
import { HttpClient }    from '@angular/common/http';
import { environment }   from '../../../../../../environments/environment';

@Component({
  selector:    'app-admin-dashboard',
  standalone:  true,
  imports:     [CommonModule, RouterModule],
  templateUrl: './admin-dashboard.html',
  styleUrl:    './admin-dashboard.scss',
})
export class AdminDashboard implements OnInit {

  private http = inject(HttpClient);
  private BASE = `${environment.apiUrl}/api/v1`;

  loading      = signal(true);
  stats        = signal<any>(null);
  recentPets   = signal<any[]>([]);
  recentSubs   = signal<any[]>([]);

  ngOnInit(): void {
    this.loadAll();
  }

  private loadAll(): void {
    this.loading.set(true);

    Promise.all([
      this.http.get<any>(`${this.BASE}/admin/stats`).toPromise(),
      this.http.get<any>(`${this.BASE}/admin/pets?limit=5&page=1`).toPromise(),
      this.http.get<any>(`${this.BASE}/admin/subscriptions?limit=5&status_id=1`).toPromise(),
    ]).then(([stats, pets, subs]) => {
      this.stats.set(stats?.data ?? null);
      this.recentPets.set(pets?.data ?? []);
      this.recentSubs.set(subs?.data ?? []);
      this.loading.set(false);
    }).catch(() => this.loading.set(false));
  }

  /* ── Helpers ── */
  getPetEmoji(pet: any): string {
    const s = pet.species?.name?.toLowerCase() ?? '';
    if (s.includes('gato'))   return '🐈';
    if (s.includes('conejo')) return '🐇';
    if (s.includes('ave'))    return '🦜';
    return '🐕';
  }

  formatPrice(n: number, currency = 'COP'): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency', currency, maximumFractionDigits: 0,
    }).format(n);
  }

  get placaPct(): number {
    const t = this.stats()?.tags?.total;
    const a = this.stats()?.tags?.assigned;
    if (!t || !a) return 0;
    return Math.round((a / t) * 100);
  }

  get petsSinPlaca(): number {
    return (this.stats()?.pets?.total ?? 0) - (this.stats()?.tags?.assigned ?? 0);
  }
}