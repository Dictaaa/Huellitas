// src/app/features/admin/pages/mascotas/admin-mascotas.ts
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule }    from '@angular/common';
import { RouterModule }    from '@angular/router';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment }     from '../../../../../../environments/environment';
import Swal                from 'sweetalert2';

interface Pet {
  id:           string;
  name:         string;
  photo_url?:   string;
  sex:          string;
  status_id:    number;
  active:       boolean;
  created_at:   string;
  species?:     { name: string };
  breed?:       { name: string };
  status?:      { name: string };
  tag?:         { public_code: string };
  owner?:       { id: string; first_name: string; last_name: string; email: string };
}

interface AdoptionListing {
  id:           string;
  pet_name:     string;
  pet_sex?:     string;
  pet_age_months?: number;
  pet_description?: string;
  city?:        string;
  vaccinated:   boolean;
  sterilized:   boolean;
  status_id:    number;
  photo_urls?:  string[];
  created_at:   string;
  species?:     { name: string };
}

@Component({
  selector:    'app-admin-mascotas',
  standalone:  true,
  imports:     [CommonModule, RouterModule, FormsModule, ReactiveFormsModule],
  templateUrl: './admin-mascotas.html',
  styleUrl:    './admin-mascotas.scss',
})
export class AdminMascotas implements OnInit {

  private http = inject(HttpClient);
  private fb   = inject(FormBuilder);
  private BASE = `${environment.apiUrl}/api/v1`;

  /* ── Tabs ── */
  activeTab = signal<'mascotas' | 'adopciones'>('mascotas');

  /* ── Mascotas ── */
  pets        = signal<Pet[]>([]);
  loadingPets = signal(true);
  totalPets   = signal(0);
  pagePets    = signal(1);
  pagesPets   = signal(1);

  filterSearch  = signal('');
  filterSpecies = signal('');
  filterStatus  = signal<number | ''>('');

  selectedPet = signal<Pet | null>(null);

  /* ── Adopciones ── */
  adoptions        = signal<AdoptionListing[]>([]);
  loadingAdoptions = signal(true);
  totalAdoptions   = signal(0);

  /* ── Modal adopción ── */
  adoptionModal  = signal(false);
  savingAdoption = signal(false);
  adoptionError  = signal<string | null>(null);
  adoptionForm!: FormGroup;
  adoptionPhoto  = signal<File | null>(null);
  adoptionPreview = signal<string | null>(null);

  species = signal<any[]>([]);

  readonly sexOptions = [
    { value: 'male',    label: '♂ Macho'  },
    { value: 'female',  label: '♀ Hembra' },
    { value: 'unknown', label: '❓ Desconocido' },
  ];

  readonly statusPetMap: Record<number, { label: string; class: string }> = {
    1: { label: 'Activa',   class: 'status--active'  },
    2: { label: 'Perdida',  class: 'status--lost'    },
    3: { label: 'Fallecida',class: 'status--deceased'},
    4: { label: 'Adoptada', class: 'status--adopted' },
  };

  readonly adoptionStatusMap: Record<number, { label: string; class: string }> = {
    1: { label: 'Publicada',  class: 'status--active'    },
    2: { label: 'En proceso', class: 'status--pending'   },
    3: { label: 'Adoptada',   class: 'status--adopted'   },
    4: { label: 'Cancelada',  class: 'status--cancelled' },
  };

  ngOnInit(): void {
    this.buildForm();
    this.loadPets();
    this.loadAdoptions();
    this.loadSpecies();
  }

  private buildForm(): void {
    this.adoptionForm = this.fb.group({
      pet_name:         ['', Validators.required],
      species_id:       ['', Validators.required],
      pet_sex:          ['unknown'],
      pet_age_months:   [''],
      pet_description:  [''],
      city:             [''],
      vaccinated:       [false],
      sterilized:       [false],
    });
  }

  private loadSpecies(): void {
    this.http.get<any>(`${this.BASE}/species`).subscribe({
      next: res => this.species.set(res.data),
    });
  }

  /* ── Mascotas ── */
  loadPets(): void {
    this.loadingPets.set(true);
    let params = new HttpParams()
      .set('page',  this.pagePets())
      .set('limit', 20);

    if (this.filterSearch())        params = params.set('search',     this.filterSearch());
    if (this.filterSpecies())       params = params.set('species_id', this.filterSpecies());
    if (this.filterStatus() !== '') params = params.set('status_id',  String(this.filterStatus()));

    this.http.get<any>(`${this.BASE}/admin/pets`, { params }).subscribe({
      next: res => {
        this.pets.set(res.data);
        this.totalPets.set(res.total);
        this.pagesPets.set(res.pages);
        this.loadingPets.set(false);
      },
      error: () => this.loadingPets.set(false),
    });
  }

  applyPetFilters(): void { this.pagePets.set(1); this.loadPets(); }
  clearPetFilters(): void {
    this.filterSearch.set('');
    this.filterSpecies.set('');
    this.filterStatus.set('');
    this.pagePets.set(1);
    this.loadPets();
  }

  prevPetPage(): void {
    if (this.pagePets() <= 1) return;
    this.pagePets.update(p => p - 1);
    this.loadPets();
  }

  nextPetPage(): void {
    if (this.pagePets() >= this.pagesPets()) return;
    this.pagePets.update(p => p + 1);
    this.loadPets();
  }

  async togglePetActive(pet: Pet): Promise<void> {
    const action = pet.active ? 'desactivar' : 'activar';
    const result = await Swal.fire({
      title:             `¿${action.charAt(0).toUpperCase() + action.slice(1)} mascota?`,
      text:              pet.name,
      icon:              'question',
      showCancelButton:  true,
      confirmButtonText: `Sí, ${action}`,
      confirmButtonColor:'#3B82F6',
    });
    if (!result.isConfirmed) return;

    this.http.patch(`${this.BASE}/admin/pets/${pet.id}`, { active: !pet.active })
      .subscribe({ next: () => this.loadPets() });
  }

  /* ── Adopciones ── */
  loadAdoptions(): void {
    this.loadingAdoptions.set(true);
    this.http.get<any>(`${this.BASE}/admin/adoptions`).subscribe({
      next: res => {
        this.adoptions.set(res.data);
        this.totalAdoptions.set(res.total ?? res.data.length);
        this.loadingAdoptions.set(false);
      },
      error: () => this.loadingAdoptions.set(false),
    });
  }

  openAdoptionModal(): void {
    this.adoptionModal.set(true);
    this.adoptionError.set(null);
    this.adoptionPhoto.set(null);
    this.adoptionPreview.set(null);
    this.adoptionForm.reset({ pet_sex: 'unknown', vaccinated: false, sterilized: false });
  }

  onAdoptionPhotoChange(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.adoptionPhoto.set(file);
    const reader = new FileReader();
    reader.onload = e => this.adoptionPreview.set(e.target?.result as string);
    reader.readAsDataURL(file);
  }

  saveAdoption(): void {
    this.adoptionForm.markAllAsTouched();
    if (this.adoptionForm.invalid) return;

    this.savingAdoption.set(true);
    this.adoptionError.set(null);

    const fd = new FormData();
    const v  = this.adoptionForm.value;

    Object.entries(v).forEach(([k, val]) => {
      if (val !== null && val !== undefined && val !== '') fd.append(k, String(val));
    });

    if (this.adoptionPhoto()) fd.append('photo', this.adoptionPhoto()!);

    this.http.post<any>(`${this.BASE}/admin/adoptions`, fd).subscribe({
      next: () => {
        this.savingAdoption.set(false);
        this.adoptionModal.set(false);
        this.loadAdoptions();
        Swal.fire({
          title:             '✅ Adopción publicada',
          text:              'La mascota ya aparece en la lista pública de adopciones.',
          icon:              'success',
          timer:             2500,
          showConfirmButton: false,
        });
      },
      error: err => {
        this.savingAdoption.set(false);
        this.adoptionError.set(err?.error?.message || 'Error al publicar');
      },
    });
  }

  async changeAdoptionStatus(adoption: AdoptionListing, statusId: number): Promise<void> {
    const label = this.adoptionStatusMap[statusId]?.label ?? '';
    const result = await Swal.fire({
      title:             `¿Cambiar estado a "${label}"?`,
      text:              adoption.pet_name,
      showCancelButton:  true,
      confirmButtonText: 'Sí',
      confirmButtonColor:'#3B82F6',
    });
    if (!result.isConfirmed) return;

    this.http.patch(`${this.BASE}/admin/adoptions/${adoption.id}`, { status_id: statusId })
      .subscribe({ next: () => this.loadAdoptions() });
  }

  async deleteAdoption(adoption: AdoptionListing): Promise<void> {
    const result = await Swal.fire({
      title:             '¿Eliminar esta publicación?',
      text:              adoption.pet_name,
      icon:              'warning',
      showCancelButton:  true,
      confirmButtonText: 'Eliminar',
      confirmButtonColor:'#EF4444',
    });
    if (!result.isConfirmed) return;

    this.http.delete(`${this.BASE}/admin/adoptions/${adoption.id}`)
      .subscribe({ next: () => this.loadAdoptions() });
  }

  /* ── Helpers ── */
  getPetEmoji(pet: any): string {
    const s = pet.species?.name?.toLowerCase() ?? '';
    if (s.includes('gato'))   return '🐈';
    if (s.includes('conejo')) return '🐇';
    if (s.includes('ave'))    return '🦜';
    return '🐕';
  }

  getAgeLabel(months?: number): string {
    if (!months) return '—';
    if (months < 12) return `${months} meses`;
    return `${Math.floor(months / 12)} años`;
  }

  isInvalid(f: string): boolean {
    const c = this.adoptionForm.get(f);
    return !!(c?.invalid && c?.touched);
  }
}