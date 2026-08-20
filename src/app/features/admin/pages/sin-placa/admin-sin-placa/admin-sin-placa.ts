// src/app/features/admin/pages/sin-placa/admin-sin-placa.ts
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule }    from '@angular/common';
import { RouterModule }    from '@angular/router';
import { FormsModule }     from '@angular/forms';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment }     from '../../../../../../environments/environment';
import Swal                from 'sweetalert2';

interface PetSinPlaca {
  id:           string;
  name:         string;
  photo_url?:   string;
  sex:          string;
  created_at:   string;
  species?:     { name: string };
  breed?:       { name: string };
  owner?:       {
    id:         string;
    first_name: string;
    last_name:  string;
    email:      string;
    phone?:     string;
    city?:      string;
  };
  subscriptions?: {
    status_id: number;
    plan?:     { name: string; slug: string };
  }[];
}

@Component({
  selector:    'app-admin-sin-placa',
  standalone:  true,
  imports:     [CommonModule, RouterModule, FormsModule],
  templateUrl: './admin-sin-placa.html',
  styleUrl:    './admin-sin-placa.scss',
})
export class AdminSinPlaca implements OnInit {

  private http = inject(HttpClient);
  private BASE = `${environment.apiUrl}/api/v1`;

  pets        = signal<PetSinPlaca[]>([]);
  loading     = signal(true);
  total       = signal(0);
  currentPage = signal(1);
  totalPages  = signal(1);

  filterSearch = signal('');
  filterCity   = signal('');
  assigningId  = signal<string | null>(null);

  // Panel detalle
  selectedPet = signal<PetSinPlaca | null>(null);

  ngOnInit(): void { this.loadPets(); }

  loadPets(): void {
    this.loading.set(true);
    let params = new HttpParams()
      .set('page',  this.currentPage())
      .set('limit', 20);

    this.http.get<any>(`${this.BASE}/admin/pets/without-tag`, { params }).subscribe({
      next: res => {
        this.pets.set(res.data);
        this.total.set(res.total ?? res.data.length);
        this.totalPages.set(res.pages ?? 1);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  applyFilters(): void { this.currentPage.set(1); this.loadPets(); }

  prevPage(): void {
    if (this.currentPage() <= 1) return;
    this.currentPage.update(p => p - 1);
    this.loadPets();
  }

  nextPage(): void {
    if (this.currentPage() >= this.totalPages()) return;
    this.currentPage.update(p => p + 1);
    this.loadPets();
  }

  /* ── Asignar placa manualmente desde el admin ── */
  async assignTag(pet: PetSinPlaca): Promise<void> {
    const { value: code } = await Swal.fire({
      title:             `Asignar placa a ${pet.name}`,
      html: `
        <p style="font-size:14px;color:#64748B;margin:0 0 14px">
          Ingresa el código de 6 caracteres de la placa disponible.
        </p>
        <input id="swal-code" class="swal2-input"
          placeholder="Ej: H8F32K"
          maxlength="6"
          style="text-transform:uppercase;letter-spacing:3px;font-size:18px;
                 font-weight:700;text-align:center"/>
      `,
      confirmButtonText: 'Asignar placa',
      cancelButtonText:  'Cancelar',
      showCancelButton:  true,
      confirmButtonColor:'#3B82F6',
      preConfirm: () => {
        const val = (document.getElementById('swal-code') as HTMLInputElement)?.value?.trim().toUpperCase();
        if (!val || val.length !== 6) {
          Swal.showValidationMessage('El código debe tener exactamente 6 caracteres');
          return false;
        }
        return val;
      },
    });

    if (!code) return;

    this.assigningId.set(pet.id);

    this.http.post<any>(`${this.BASE}/pets/${pet.id}/tag/assign`, {
      public_code: code,
    }).subscribe({
      next: res => {
        this.assigningId.set(null);
        Swal.fire({
          title:             `✅ Placa ${code} asignada`,
          text:              `${pet.name} ya tiene su QR activo. Envía la placa física al cliente.`,
          icon:              'success',
          confirmButtonText: 'Listo',
          confirmButtonColor:'#3B82F6',
        });
        this.selectedPet.set(null);
        this.loadPets();
      },
      error: err => {
        this.assigningId.set(null);
        Swal.fire('Error', err?.error?.message || 'No se pudo asignar la placa', 'error');
      },
    });
  }

  /* ── Generar QR automático desde el admin ── */
  async generateAutoTag(pet: PetSinPlaca): Promise<void> {
    const result = await Swal.fire({
      title:             `Generar QR para ${pet.name}`,
      text:              'Se generará un código automático y se asignará a esta mascota.',
      icon:              'question',
      showCancelButton:  true,
      confirmButtonText: 'Generar QR',
      cancelButtonText:  'Cancelar',
      confirmButtonColor:'#FF9933',
    });

    if (!result.isConfirmed) return;

    this.assigningId.set(pet.id);

    // Llama al endpoint que genera el tag automático
    this.http.post<any>(`${this.BASE}/admin/pets/${pet.id}/generate-tag`, {}).subscribe({
      next: res => {
        this.assigningId.set(null);
        Swal.fire({
          title:             `✅ QR generado: ${res.data?.public_code}`,
          text:              'El QR está activo. Imprime la placa y envíala al cliente.',
          icon:              'success',
          confirmButtonColor:'#FF9933',
        });
        this.selectedPet.set(null);
        this.loadPets();
      },
      error: err => {
        this.assigningId.set(null);
        Swal.fire('Error', err?.error?.message || 'No se pudo generar el QR', 'error');
      },
    });
  }

  /* ── Helpers ── */
  getPetEmoji(pet: PetSinPlaca): string {
    const s = pet.species?.name?.toLowerCase() ?? '';
    if (s.includes('gato'))   return '🐈';
    if (s.includes('conejo')) return '🐇';
    if (s.includes('ave'))    return '🦜';
    return '🐕';
  }

  getPlanName(pet: PetSinPlaca): string {
    const sub = pet.subscriptions?.find(s => s.status_id === 1);
    return sub?.plan?.name ?? 'Sin plan';
  }

  hasPlan(pet: PetSinPlaca): boolean {
    return !!pet.subscriptions?.some(s => s.status_id === 1);
  }

  get filteredPets(): PetSinPlaca[] {
    const q    = this.filterSearch().toLowerCase();
    const city = this.filterCity().toLowerCase();
    return this.pets().filter(p => {
      const matchQ    = !q    || p.name.toLowerCase().includes(q) ||
                        p.owner?.email?.toLowerCase().includes(q) ||
                        p.owner?.first_name?.toLowerCase().includes(q);
      const matchCity = !city || p.owner?.city?.toLowerCase().includes(city);
      return matchQ && matchCity;
    });
  }
}