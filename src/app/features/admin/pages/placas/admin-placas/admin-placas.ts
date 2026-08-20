// src/app/features/admin/pages/placas/admin-placas.ts
import {
  Component, OnInit, inject, signal, computed, ElementRef, ViewChild
} from '@angular/core';
import { CommonModule }          from '@angular/common';
import { RouterModule }          from '@angular/router';
import { FormsModule }           from '@angular/forms';
import { HttpClient, HttpParams } from '@angular/common/http';
import { AuthService }           from '../../../../../core/services/auth.service';
import { environment }           from '../../../../../../environments/environment';

interface PetTag {
  id:          number;
  public_code: string;
  qr_token:    string;
  status_id:   number;
  batch_code:  string;
  created_at:  string;
  pet_id:      number | null;
  status?:     { name: string };
  pet?: {
    name:   string;
    owner?: { first_name: string; last_name: string; email: string; city?: string };
  };
}

interface Batch {
  batch_code:  string;
  total:       string;
  available:   string;
  assigned:    string;
  created_at:  string;
}

@Component({
  selector:    'app-admin-placas',
  standalone:  true,
  imports:     [CommonModule, RouterModule, FormsModule],
  templateUrl: './admin-placas.html',
  styleUrl:    './admin-placas.scss',
})
export class AdminPlacas implements OnInit {

  private http = inject(HttpClient);
  auth         = inject(AuthService);

  private get BASE() { return `${environment.apiUrl}/api/v1`; }

  /* ── Estado ── */
  tags        = signal<PetTag[]>([]);
  batches     = signal<Batch[]>([]);
  loading     = signal(true);
  total       = signal(0);
  currentPage = signal(1);
  totalPages  = signal(1);

  /* ── Filtros ── */
  filterStatus = signal<number | ''>('');
  filterBatch  = signal('');
  filterSearch = signal('');

  /* ── Tabs ── */
  activeTab = signal<'placas' | 'lotes'>('placas');

  /* ── Modal generar lote ── */
  genModalOpen = signal(false);
  genQty       = signal(20);
  genBatch     = signal(`BATCH-${new Date().toISOString().slice(0,10)}`);
  generating   = signal(false);
  genError     = signal<string | null>(null);
  genSuccess   = signal<string | null>(null);

  /* ── Detalle de placa (para ver QR) ── */
  selectedTag  = signal<PetTag | null>(null);
  qrDataUrl    = signal<string | null>(null);
  printLoading = signal(false);

  /* ── Computed ── */
  availableCount = computed(() => this.tags().filter(t => t.status_id === 1).length);
  assignedCount  = computed(() => this.tags().filter(t => t.status_id === 2).length);

  ngOnInit(): void {
    this.loadTags();
    this.loadBatches();
  }

  private loadTags(): void {
    this.loading.set(true);
    let params = new HttpParams()
      .set('page',  this.currentPage())
      .set('limit', 20);

    if (this.filterStatus() !== '') params = params.set('status_id', String(this.filterStatus()));
    if (this.filterBatch())         params = params.set('batch_code', this.filterBatch());
    if (this.filterSearch())        params = params.set('search', this.filterSearch());

    this.http.get<any>(`${this.BASE}/admin/tags`, { params }).subscribe({
      next: res => {
        this.tags.set(res.data);
        this.total.set(res.total);
        this.totalPages.set(res.pages);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  private loadBatches(): void {
    this.http.get<any>(`${this.BASE}/admin/tags/batches`).subscribe({
      next: res => this.batches.set(res.data),
    });
  }

  applyFilters(): void {
    this.currentPage.set(1);
    this.loadTags();
  }

  clearFilters(): void {
    this.filterStatus.set('');
    this.filterBatch.set('');
    this.filterSearch.set('');
    this.currentPage.set(1);
    this.loadTags();
  }

  prevPage(): void {
    if (this.currentPage() <= 1) return;
    this.currentPage.update(p => p - 1);
    this.loadTags();
  }

  nextPage(): void {
    if (this.currentPage() >= this.totalPages()) return;
    this.currentPage.update(p => p + 1);
    this.loadTags();
  }

  /* ── Generar lote ── */
  openGenModal(): void {
    this.genModalOpen.set(true);
    this.genError.set(null);
    this.genSuccess.set(null);
    this.genBatch.set(`BATCH-${new Date().toISOString().slice(0,10)}`);
    this.genQty.set(20);
  }

  generateBatch(): void {
    if (this.genQty() < 1 || this.genQty() > 500) {
      this.genError.set('Cantidad debe ser entre 1 y 500');
      return;
    }
    this.generating.set(true);
    this.genError.set(null);

    this.http.post<any>(`${this.BASE}/admin/tags/batch`, {
      quantity:   this.genQty(),
      batch_code: this.genBatch(),
    }).subscribe({
      next: res => {
        this.generating.set(false);
        this.genSuccess.set(res.message);
        this.loadTags();
        this.loadBatches();
        setTimeout(() => {
          this.genModalOpen.set(false);
          this.genSuccess.set(null);
        }, 2000);
      },
      error: err => {
        this.generating.set(false);
        this.genError.set(err?.error?.message || 'Error al generar placas');
      },
    });
  }

  /* ── Ver detalle / QR ── */
  openTag(tag: PetTag): void {
    this.selectedTag.set(tag);
    this.qrDataUrl.set(null);
    this.generateQRDataUrl(tag);
  }

  closeTag(): void {
    this.selectedTag.set(null);
    this.qrDataUrl.set(null);
  }

  private generateQRDataUrl(tag: PetTag): void {
    const url = `${window.location.origin}/p/${tag.public_code}`;

    // Usa la librería qrcode para generar el dataURL
    import('qrcode').then(QRCode => {
      QRCode.toDataURL(url, {
        width:                400,
        margin:               2,
        errorCorrectionLevel: 'H',
        color: { dark: '#1A1A1A', light: '#FFFFFF' },
      }).then(dataUrl => {
        this.qrDataUrl.set(dataUrl);
      });
    }).catch(() => {
      // Fallback a la API de QR si no está instalada
      const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(url)}&ecc=H`;
      this.qrDataUrl.set(qrApiUrl);
    });
  }

  /* ── Descargar PNG ── */
  downloadPNG(tag: PetTag): void {
    const dataUrl = this.qrDataUrl();
    if (!dataUrl) return;

    const a = document.createElement('a');
    a.href     = dataUrl;
    a.download = `huellita-qr-${tag.public_code}.png`;
    a.click();
  }

  /* ── Imprimir lote PDF ── */
  printBatch(batchCode: string): void {
    this.printLoading.set(true);

    // Obtener todas las placas del lote
    const params = new HttpParams()
      .set('batch_code', batchCode)
      .set('limit', 500);

    this.http.get<any>(`${this.BASE}/admin/tags`, { params }).subscribe({
      next: async res => {
        const tags: PetTag[] = res.data;
        await this.generatePDF(tags, batchCode);
        this.printLoading.set(false);
      },
      error: () => this.printLoading.set(false),
    });
  }

  private async generatePDF(tags: PetTag[], batchCode: string): Promise<void> {
    // Genera QRs y abre ventana de impresión
    const qrModule = await import('qrcode').catch(() => null);

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const rows: string[] = [];

    for (let i = 0; i < tags.length; i++) {
      const tag = tags[i];
      const url = `${window.location.origin}/p/${tag.public_code}`;

      let qrImg = '';
      if (qrModule) {
        try {
          const dataUrl = await qrModule.toDataURL(url, {
            width: 200, margin: 1, errorCorrectionLevel: 'H',
          });
          qrImg = `<img src="${dataUrl}" width="140" height="140"/>`;
        } catch { qrImg = ''; }
      } else {
        const fallback = `https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(url)}&ecc=H`;
        qrImg = `<img src="${fallback}" width="140" height="140"/>`;
      }

      if (i % 3 === 0) rows.push('<tr>');

      rows.push(`
        <td>
          <div class="qr-cell">
            <div class="qr-logo">🐾 Huellita</div>
            ${qrImg}
            <div class="qr-code">${tag.public_code}</div>
            <div class="qr-url">huellita.co/p/${tag.public_code}</div>
          </div>
        </td>
      `);

      if (i % 3 === 2 || i === tags.length - 1) rows.push('</tr>');
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8"/>
        <title>Placas QR — ${batchCode}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: 'Inter', sans-serif; background: white; }
          h1 { font-size: 18px; padding: 16px 20px; border-bottom: 1px solid #eee;
               color: #1A1A1A; }
          h1 span { color: #FF9933; }
          table { width: 100%; border-collapse: collapse; }
          td { width: 33.33%; padding: 12px; border: 1px solid #eee; vertical-align: top; }
          .qr-cell {
            display:         flex;
            flex-direction:  column;
            align-items:     center;
            gap:             6px;
            padding:         16px 12px;
            border:          2px solid #FF9933;
            border-radius:   12px;
            background:      #FFF5E0;
          }
          .qr-logo  { font-size: 14px; font-weight: 800; color: #FF9933; }
          .qr-code  { font-size: 20px; font-weight: 800; color: #1A1A1A;
                      letter-spacing: 3px; }
          .qr-url   { font-size: 10px; color: #8A8078; }
          @media print {
            @page { margin: 10mm; }
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          }
        </style>
      </head>
      <body>
        <h1>🐾 Huellita — Lote <span>${batchCode}</span> (${tags.length} placas)</h1>
        <table>${rows.join('')}</table>
      </body>
      </html>
    `);

    printWindow.document.close();
    setTimeout(() => printWindow.print(), 800);
  }

  /* ── Helpers ── */
  getStatusLabel(statusId: number): string {
    return statusId === 1 ? 'Disponible' : statusId === 2 ? 'Asignada' : 'Inactiva';
  }

  getStatusClass(statusId: number): string {
    return statusId === 1 ? 'status--available' :
           statusId === 2 ? 'status--assigned'  : 'status--inactive';
  }
}