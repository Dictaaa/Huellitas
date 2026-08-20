// src/app/shared/components/placa-notice/placa-notice.ts
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule }  from '@angular/common';
import { ConfigService } from '../../../core/services/config.service';

@Component({
  selector:   'app-placa-notice',
  standalone:  true,
  imports:     [CommonModule],
  template: `
    <div class="placa-notice" *ngIf="config.placa as p">
      <div class="placa-notice__icon">🏷️</div>
      <div class="placa-notice__content">
        <p class="placa-notice__title">
          Cada mascota incluye una <strong>placa física con QR</strong>
          por un pago único de
          <strong class="placa-notice__price">{{ config.formatPlacaPrice() }}</strong>
          <span *ngIf="p.price === 0" class="placa-notice__tbd">(precio por definir)</span>
        </p>
        <p class="placa-notice__sub">
          {{ p.description }}
          <span *ngIf="p.shipping_days"> · Envío en {{ p.shipping_days }} días hábiles.</span>
        </p>
        <p class="placa-notice__sub">
          ℹ️ Este cobro se realiza <strong>al crear cada mascota</strong>, una sola vez.
          Si pierdes la placa puedes solicitar una reposición con el mismo costo.
        </p>
      </div>
    </div>
  `,
  styles: [`
    .placa-notice {
      display:       flex;
      gap:           14px;
      background:    #FFF5E0;
      border:        1.5px solid rgba(255,153,51,.35);
      border-radius: 14px;
      padding:       16px 18px;
      font-family:   'Inter','Segoe UI',system-ui,sans-serif;

      &__icon  { font-size: 28px; flex-shrink: 0; margin-top: 2px; }

      &__content {
        display:        flex;
        flex-direction: column;
        gap:            4px;
      }

      &__title {
        font-size:   14px;
        color:       #1A1A1A;
        margin:      0;
        line-height: 1.5;
      }

      &__price {
        color:       #FF9933;
        font-size:   15px;
      }

      &__tbd {
        font-size:   12px;
        color:       #8A8078;
        font-weight: normal;
      }

      &__sub {
        font-size:   13px;
        color:       #8A8078;
        margin:      0;
        line-height: 1.5;
      }
    }
  `],
})
export class PlacaNotice implements OnInit {
  config = inject(ConfigService);

  ngOnInit(): void {
    this.config.load();
  }
}