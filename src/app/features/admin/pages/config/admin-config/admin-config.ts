// src/app/features/admin/pages/config/admin-config.ts
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule }  from '@angular/common';
import { FormsModule }   from '@angular/forms';
import { HttpClient }    from '@angular/common/http';
import { environment }   from '../../../../../../environments/environment';

interface ConfigRow {
  key:         string;
  value:       string;
  description: string;
}

@Component({
  selector:    'app-admin-config',
  standalone:  true,
  imports:     [CommonModule, FormsModule],
  templateUrl: './admin-config.html',
  styleUrl:    './admin-config.scss',
})
export class AdminConfig implements OnInit {

  private http = inject(HttpClient);
  private BASE = `${environment.apiUrl}/api/v1`;

  rows     = signal<ConfigRow[]>([]);
  loading  = signal(true);
  saving   = signal<string | null>(null);
  success  = signal<string | null>(null);
  error    = signal<string | null>(null);

  ngOnInit(): void {
    this.http.get<{ data: ConfigRow[] }>(`${this.BASE}/admin/config`).subscribe({
      next:  res => { this.rows.set(res.data); this.loading.set(false); },
      error: ()  => this.loading.set(false),
    });
  }

  save(row: ConfigRow): void {
    this.saving.set(row.key);
    this.success.set(null);
    this.error.set(null);

    this.http.patch<any>(`${this.BASE}/admin/config`, {
      key:   row.key,
      value: row.value,
    }).subscribe({
      next: () => {
        this.saving.set(null);
        this.success.set(`"${row.key}" actualizado correctamente`);
        setTimeout(() => this.success.set(null), 3000);
      },
      error: err => {
        this.saving.set(null);
        this.error.set(err?.error?.message || 'Error al guardar');
      },
    });
  }

  getLabel(key: string): string {
    const labels: Record<string, string> = {
      placa_price:        '💰 Precio de la placa (COP)',
      placa_currency:     '💱 Moneda',
      placa_description:  '📝 Descripción de la placa',
      placa_shipping_days:'🚚 Días de envío estimados',
      placa_enabled:      '✅ Cobro de placa habilitado (true/false)',
    };
    return labels[key] || key;
  }

  isPlacaPrice(key: string): boolean { return key === 'placa_price'; }

  formatPrice(val: string): string {
    const n = Number(val);
    if (!n) return 'Sin definir';
    return new Intl.NumberFormat('es-CO', {
      style: 'currency', currency: 'COP', maximumFractionDigits: 0,
    }).format(n);
  }
}