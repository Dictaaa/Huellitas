// src/app/core/services/config.service.ts
import { Injectable, inject, signal } from '@angular/core';
import { HttpClient }                 from '@angular/common/http';
import { environment }                from '../../../environments/environment';
import { tap }                        from 'rxjs';

export interface PlacaConfig {
  price:         number;
  currency:      string;
  description:   string;
  shipping_days: number;
  enabled:       boolean;
}

export interface AppConfig {
  placa: PlacaConfig;
}

@Injectable({ providedIn: 'root' })
export class ConfigService {

  private http = inject(HttpClient);
  private BASE = `${environment.apiUrl}/api/v1`;

  // Signal global para no hacer múltiples requests
  config = signal<AppConfig | null>(null);

  load() {
    if (this.config()) return;  // ya cargado

    this.http.get<{ data: AppConfig }>(`${this.BASE}/config`).pipe(
      tap(res => this.config.set(res.data))
    ).subscribe();
  }

  get placa(): PlacaConfig | null {
    return this.config()?.placa ?? null;
  }

  formatPlacaPrice(): string {
    const p = this.placa;
    if (!p || p.price === 0) return 'Por definir';
    return new Intl.NumberFormat('es-CO', {
      style:                 'currency',
      currency:              p.currency,
      maximumFractionDigits: 0,
    }).format(p.price);
  }
}