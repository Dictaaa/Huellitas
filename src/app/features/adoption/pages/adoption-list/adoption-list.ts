// src/app/features/adoption/pages/adoption-list/adoption-list.ts
import {
  Component, OnInit, inject, signal, computed
} from '@angular/core';
import { CommonModule }   from '@angular/common';
import { RouterModule }   from '@angular/router';
import { FormsModule }    from '@angular/forms';
import { ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';
import { AuthService }    from '../../../../core/services/auth.service';
import {
  AdoptionService, AdoptionListing, AdoptionFilters
} from '../../../../core/services/adoption.service';
import { PetService }     from '../../../../core/services/pet.service';

const CITY_LIST = [
  'Bogotá','Medellín','Cali','Barranquilla',
  'Cartagena','Bucaramanga','Manizales',
];

@Component({
  selector:    'app-adoption-list',
  standalone:  true,
  imports:     [CommonModule, RouterModule, FormsModule, ReactiveFormsModule],
  templateUrl: './adoption-list.html',
  styleUrl:    './adoption-list.scss',
})
export class AdoptionList implements OnInit {

  private adoptionService = inject(AdoptionService);
  private petService      = inject(PetService);
  auth                    = inject(AuthService);
  private fb              = inject(FormBuilder);

  /* ── Estado ── */
  listings    = signal<AdoptionListing[]>([]);
  species     = signal<any[]>([]);
  loading     = signal(true);
  total       = signal(0);
  currentPage = signal(1);
  totalPages  = signal(1);

  /* ── Filtros ── */
  filterSpecies    = signal<number | null>(null);
  filterCity       = signal('');
  filterSex        = signal('');
  filterMaxAge     = signal<number | null>(null);   // en meses
  filterVaccinated = signal<boolean | null>(null);
  filterSterilized = signal<boolean | null>(null);

  readonly cityList = CITY_LIST;

  readonly sexOptions = [
    { value: 'male',    label: '♂ Macho'  },
    { value: 'female',  label: '♀ Hembra' },
  ];

  readonly ageOptions = [
    { value: 3,   label: 'Menos de 3 meses'  },
    { value: 6,   label: 'Menos de 6 meses'  },
    { value: 12,  label: 'Menos de 1 año'    },
    { value: 24,  label: 'Menos de 2 años'   },
    { value: 60,  label: 'Menos de 5 años'   },
    { value: 999, label: 'Mayor de 5 años'   },
  ];

  /* ── Filtros activos (para mostrar chips) ── */
  activeFilters = computed(() => {
    const filters: { key: string; label: string }[] = [];
    if (this.filterSpecies()) {
      const sp = this.species().find(s => s.id === this.filterSpecies());
      if (sp) filters.push({ key: 'species', label: sp.name });
    }
    if (this.filterCity())    filters.push({ key: 'city',       label: this.filterCity() });
    if (this.filterSex())     filters.push({ key: 'sex',        label: this.filterSex() === 'male' ? '♂ Macho' : '♀ Hembra' });
    if (this.filterMaxAge())  filters.push({ key: 'age',        label: this.ageOptions.find(a => a.value === this.filterMaxAge())?.label ?? '' });
    if (this.filterVaccinated() !== null) filters.push({ key: 'vaccinated', label: '✓ Vacunado' });
    if (this.filterSterilized() !== null) filters.push({ key: 'sterilized', label: '✓ Esterilizado' });
    return filters;
  });

  hasFilters = computed(() => this.activeFilters().length > 0);

  /* ── Detalle ── */
  selectedListing = signal<AdoptionListing | null>(null);
  applyForm!:       FormGroup;
  applying          = signal(false);
  applySuccess      = signal(false);
  applyError        = signal<string | null>(null);

  ngOnInit(): void {
    this.applyForm = this.fb.group({ message: [''] });
    this.petService.getSpecies().subscribe({
      next: res => this.species.set(res.data),
    });
    this.load();
  }

  private load(): void {
    this.loading.set(true);

    const filters: AdoptionFilters & any = {
      page:  this.currentPage(),
      limit: 12,
    };
    if (this.filterSpecies())            filters.species_id  = this.filterSpecies()!;
    if (this.filterCity())               filters.city        = this.filterCity();
    if (this.filterSex())                filters.sex         = this.filterSex();
    if (this.filterMaxAge())             filters.max_age     = this.filterMaxAge()!;
    if (this.filterVaccinated() !== null)filters.vaccinated  = this.filterVaccinated()!;
    if (this.filterSterilized() !== null)filters.sterilized  = this.filterSterilized()!;

    this.adoptionService.getListings(filters).subscribe({
      next: res => {
        this.listings.set(res.data);
        this.total.set(res.total);
        this.totalPages.set(res.pages);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  /* ── Métodos de filtro ── */
  onSpeciesChange(val: string):  void { this.filterSpecies.set(val ? Number(val) : null); this.reset(); }
  onCityChange(val: string):     void { this.filterCity.set(val);    this.reset(); }
  onSexChange(val: string):      void { this.filterSex.set(val);     this.reset(); }
  onAgeChange(val: string):      void { this.filterMaxAge.set(val ? Number(val) : null); this.reset(); }

  toggleVaccinated(): void {
    this.filterVaccinated.set(this.filterVaccinated() === null ? true : null);
    this.reset();
  }

  toggleSterilized(): void {
    this.filterSterilized.set(this.filterSterilized() === null ? true : null);
    this.reset();
  }

  removeFilter(key: string): void {
    if (key === 'species')    this.filterSpecies.set(null);
    if (key === 'city')       this.filterCity.set('');
    if (key === 'sex')        this.filterSex.set('');
    if (key === 'age')        this.filterMaxAge.set(null);
    if (key === 'vaccinated') this.filterVaccinated.set(null);
    if (key === 'sterilized') this.filterSterilized.set(null);
    this.reset();
  }

  clearFilters(): void {
    this.filterSpecies.set(null);
    this.filterCity.set('');
    this.filterSex.set('');
    this.filterMaxAge.set(null);
    this.filterVaccinated.set(null);
    this.filterSterilized.set(null);
    this.reset();
  }

  private reset(): void { this.currentPage.set(1); this.load(); }

  /* ── Paginación ── */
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

  /* ── Detalle ── */
  openDetail(listing: AdoptionListing): void {
    this.selectedListing.set(listing);
    this.applySuccess.set(false);
    this.applyError.set(null);
    this.applyForm.reset();
  }

  closeDetail(): void { this.selectedListing.set(null); }

  apply(): void {
    if (!this.auth.isLoggedIn()) { window.location.href = '/login'; return; }
    this.applying.set(true);
    this.applyError.set(null);

    this.adoptionService.apply(
      this.selectedListing()!.id,
      this.applyForm.value.message
    ).subscribe({
      next:  () => { this.applying.set(false); this.applySuccess.set(true); },
      error: err => {
        this.applying.set(false);
        this.applyError.set(err?.error?.message || 'Error al enviar solicitud');
      },
    });
  }

  /* ── Helpers ── */
  getPetEmoji(listing: AdoptionListing): string {
    const s = listing.species?.name?.toLowerCase() ?? '';
    if (s.includes('gato'))   return '🐈';
    if (s.includes('conejo')) return '🐇';
    if (s.includes('ave'))    return '🦜';
    return '🐕';
  }

  getAgeLabel(months?: number): string {
    if (!months) return '';
    if (months < 1)  return 'Recién nacido';
    if (months < 12) return `${months} meses`;
    const y = Math.floor(months / 12);
    return `${y} ${y === 1 ? 'año' : 'años'}`;
  }
}