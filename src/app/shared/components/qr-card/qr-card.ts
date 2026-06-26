// src/app/shared/components/qr-card/qr-card.ts

import {
  Component,
  Input,
  OnChanges,
  SimpleChanges,
  ElementRef,
  ViewChild,
  AfterViewInit,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';

declare var QRCode: any; // cargado desde CDN en index.html

@Component({
  selector:    'app-qr-card',
  standalone:  true,
  imports:     [CommonModule],
  templateUrl: './qr-card.html',
  styleUrls:   ['./qr-card.scss'],
})
export class QrCard implements OnChanges, AfterViewInit {

  /** Token único de la mascota */
  @Input() token!: string;

  /** Nombre para mostrar en la tarjeta */
  @Input() petName  = '';

  /** Emoji de la especie */
  @Input() petEmoji = '🐾';

  /** Color principal de la tarjeta */
  @Input() accentColor = '#FF9933';

  /** Tamaño del QR en px */
  @Input() qrSize = 160;

  /** Si true, muestra botón de descarga */
  @Input() showDownload = true;

  @ViewChild('qrContainer', { static: false })
  qrContainer!: ElementRef<HTMLDivElement>;

  private baseUrl = window.location.origin;
  qrUrl = '';

  get publicUrl(): string {
    return `${this.baseUrl}/p/${this.token}`;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['token'] && this.token) {
      this.qrUrl = this.publicUrl;
      // Si la vista ya está inicializada, regenera el QR
      if (this.qrContainer) this.generateQR();
    }
  }

  ngAfterViewInit(): void {
    if (this.token) {
      this.qrUrl = this.publicUrl;
      this.generateQR();
    }
  }

  private generateQR(): void {
    const el = this.qrContainer.nativeElement;
    el.innerHTML = '';   // limpiar anterior

    if (typeof QRCode === 'undefined') {
      // QRCode no cargó aún — reintenta en 500ms
      setTimeout(() => this.generateQR(), 500);
      return;
    }

    new QRCode(el, {
      text:           this.publicUrl,
      width:          this.qrSize,
      height:         this.qrSize,
      colorDark:      '#1A1A1A',
      colorLight:     '#FFFFFF',
      correctLevel:   QRCode.CorrectLevel.H,   // alta tolerancia a errores
    });
  }

  /** Descarga el QR como PNG */
  downloadQR(): void {
    const canvas = this.qrContainer.nativeElement.querySelector('canvas');
    if (!canvas) return;

    const link      = document.createElement('a');
    link.download   = `huellita-qr-${this.petName.toLowerCase() || this.token}.png`;
    link.href       = (canvas as HTMLCanvasElement).toDataURL('image/png');
    link.click();
  }

  /** Copia el link público al portapapeles */
  async copyLink(): Promise<void> {
    await navigator.clipboard.writeText(this.publicUrl);
    this.copied = true;
    setTimeout(() => (this.copied = false), 2000);
  }

  copied = false;
}