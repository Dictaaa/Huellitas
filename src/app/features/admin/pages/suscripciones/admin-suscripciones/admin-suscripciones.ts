// src/app/features/admin/pages/suscripciones/admin-suscripciones.ts
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule }    from '@angular/common';
import { RouterModule }    from '@angular/router';
import { FormsModule }     from '@angular/forms';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment }     from '../../../../../../environments/environment';

interface Subscription {
  id:           string;
  user_id:      string;
  plan_id:      string;
  status_id:    number;
  starts_at:    string;
  ends_at:      string | null;
  cancelled_at: string | null;
  payment_provider: string | null;
  created_at:   string;
  plan?:  { name: string; slug: string; price: number; currency: string; billing_period: string; max_pets: number };
  status?:{ name: string };
  user?:  { id: string; first_name: string; last_name: string; email: string; city?: string };
}

@Component({
  selector:    'app-admin-suscripciones',
  standalone:  true,
  imports:     [CommonModule, RouterModule, FormsModule],
  templateUrl: './admin-suscripciones.html',
  styleUrl:    './admin-suscripciones.scss',
})
export class AdminSuscripciones implements OnInit {

  private http = inject(HttpClient);
  private BASE = `${environment.apiUrl}/api/v1`;

  subs        = signal<Subscription[]>([]);
  loading     = signal(true);
  total       = signal(0);
  currentPage = signal(1);
  totalPages  = signal(1);

  // Filtros
  filterStatus = signal<number | ''>('');
  filterPlan   = signal('');
  filterSearch = signal('');

  // Stats
  stats = signal<any>(null);

  // Detalle
  selectedSub = signal<Subscription | null>(null);

  ngOnInit(): void {
    this.loadStats();
    this.loadSubs();
  }

  private loadStats(): void {
    this.http.get<any>(`${this.BASE}/admin/stats`).subscribe({
      next: res => this.stats.set(res.data),
    });
  }

  loadSubs(): void {
    this.loading.set(true);
    let params = new HttpParams()
      .set('page',  this.currentPage())
      .set('limit', 20);

    if (this.filterStatus() !== '') params = params.set('status_id', String(this.filterStatus()));
    if (this.filterPlan())          params = params.set('plan_id',   this.filterPlan());

    this.http.get<any>(`${this.BASE}/admin/subscriptions`, { params }).subscribe({
      next: res => {
        this.subs.set(res.data);
        this.total.set(res.total);
        this.totalPages.set(res.pages);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  applyFilters(): void { this.currentPage.set(1); this.loadSubs(); }
  clearFilters(): void {
    this.filterStatus.set('');
    this.filterPlan.set('');
    this.filterSearch.set('');
    this.currentPage.set(1);
    this.loadSubs();
  }

  prevPage(): void {
    if (this.currentPage() <= 1) return;
    this.currentPage.update(p => p - 1);
    this.loadSubs();
  }

  nextPage(): void {
    if (this.currentPage() >= this.totalPages()) return;
    this.currentPage.update(p => p + 1);
    this.loadSubs();
  }

  // Filtro local por búsqueda de email/nombre
  get filteredSubs(): Subscription[] {
    const q = this.filterSearch().toLowerCase();
    if (!q) return this.subs();
    return this.subs().filter(s =>
      s.user?.email?.toLowerCase().includes(q) ||
      s.user?.first_name?.toLowerCase().includes(q) ||
      s.user?.last_name?.toLowerCase().includes(q)
    );
  }

  /* ── Helpers ── */
  getStatusLabel(statusId: number): string {
    return ({ 1: 'Activa', 2: 'Pendiente', 3: 'Cancelada', 4: 'Vencida' } as any)[statusId] ?? 'Desconocido';
  }

  getStatusClass(statusId: number): string {
    return ({ 1: 'status--active', 2: 'status--pending', 3: 'status--cancelled', 4: 'status--expired' } as any)[statusId] ?? '';
  }

  formatPrice(n: number, currency = 'COP'): string {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency, maximumFractionDigits: 0 }).format(n);
  }

  daysLeft(sub: Subscription): number | null {
    if (!sub.ends_at) return null;
    const diff = new Date(sub.ends_at).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  }

  getPeriodLabel(period: string): string {
    return ({ monthly: 'Mensual', yearly: 'Anual', one_time: 'Único' } as any)[period] ?? period;
  }
}