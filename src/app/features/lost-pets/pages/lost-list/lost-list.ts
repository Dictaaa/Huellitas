// src/app/features/lost-pets/pages/lost-list/lost-list.ts
import {
  Component, OnInit, inject, signal, computed
} from '@angular/core';
import { CommonModule }  from '@angular/common';
import { RouterModule }  from '@angular/router';
import {
  LostPetListService, LostPetReport, LostFilters
} from '../../../../core/services/lost-pet-list.service';
import { PetService }    from '../../../../core/services/pet.service';

const CITY_LIST = [
  'Bogotá','Medellín','Cali','Barranquilla',
  'Cartagena','Bucaramanga','Manizales',
];

@Component({
  selector:    'app-lost-list',
  standalone:  true,
  imports:     [CommonModule, RouterModule],
  templateUrl: './lost-list.html',
  styleUrl:    './lost-list.scss',
})
export class LostList implements OnInit {

  private lostService = inject(LostPetListService);
  private petService  = inject(PetService);

  reports      = signal<LostPetReport[]>([]);
  species      = signal<any[]>([]);
  loading      = signal(true);
  total        = signal(0);
  currentPage  = signal(1);
  totalPages   = signal(1);

  filterSpecies = signal<number | null>(null);
  filterCity    = signal('');
  readonly cityList = CITY_LIST;

  selected = signal<LostPetReport | null>(null);

  hasActiveFilters = computed(() =>
    !!this.filterSpecies() || !!this.filterCity()
  );

  ngOnInit(): void {
    this.petService.getSpecies().subscribe({
      next: res => this.species.set(res.data),
    });
    this.load();
  }

  private load(): void {
    this.loading.set(true);

    const filters: LostFilters = {
      page:  this.currentPage(),
      limit: 12,
    };
    if (this.filterSpecies()) filters.species_id = this.filterSpecies()!;
    if (this.filterCity())    filters.city       = this.filterCity();

    this.lostService.getLostPets(filters).subscribe({
      next: res => {
        this.reports.set(res.data);
        this.total.set(res.total);
        this.totalPages.set(res.pages);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onSpeciesChange(val: string): void {
    this.filterSpecies.set(val ? Number(val) : null);
    this.currentPage.set(1);
    this.load();
  }

  onCityChange(val: string): void {
    this.filterCity.set(val);
    this.currentPage.set(1);
    this.load();
  }

  clearFilters(): void {
    this.filterSpecies.set(null);
    this.filterCity.set('');
    this.currentPage.set(1);
    this.load();
  }

  prevPage(): void {
    if (this.currentPage() <= 1) return;
    this.currentPage.update(p => p - 1);
    this.load();
  }

  nextPage(): void {
    if (this.currentPage() >= this.totalPages()) return;
    this.currentPage.update(p => p + 1);
    this.load();
  }

  openDetail(r: LostPetReport): void  { this.selected.set(r); }
  closeDetail(): void                  { this.selected.set(null); }

  getPetEmoji(r: LostPetReport): string {
    const s = r.pet.species?.name?.toLowerCase() ?? '';
    if (s.includes('gato'))   return '🐈';
    if (s.includes('conejo')) return '🐇';
    if (s.includes('ave'))    return '🦜';
    return '🐕';
  }

  getDaysLost(lost_at: string): string {
    const diff = Math.floor(
      (Date.now() - new Date(lost_at).getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diff === 0) return 'Hoy';
    if (diff === 1) return 'Ayer';
    return `Hace ${diff} días`;
  }

  getWhatsAppUrl(r: LostPetReport): string {
    if (!r.contact_phone) return '';
    const msg = encodeURIComponent(
      `Hola ${r.contact_name || ''}, creo que encontré a ${r.pet.name} 🐾.`
    );
    return `https://wa.me/57${r.contact_phone}?text=${msg}`;
  }
}