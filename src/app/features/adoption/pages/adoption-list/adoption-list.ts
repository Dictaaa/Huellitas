// adoption-list.ts
import {
  Component,
  OnInit,
  OnDestroy,
  AfterViewInit,
  signal,
  computed,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

/* ── Modelo ── */
export interface AdoptionPet {
  id:          number;
  name:        string;
  species:     string;   // Perro | Gato | Conejo | Ave | Reptil | Otro
  breed:       string;
  age:         string;   // "2 años" | "6 meses"
  ageMonths:   number;   // para filtrar numéricamente
  sex:         'Macho' | 'Hembra';
  city:        string;
  size:        'Pequeño' | 'Mediano' | 'Grande';
  emoji:       string;
  description: string;
  vaccinated:  boolean;
  sterilized:  boolean;
  urgent:      boolean;
  color:       string;   // color del avatar
  postedDays:  number;   // hace cuántos días se publicó
}

/* ── Opciones de filtros ── */
export const SPECIES_OPTIONS = ['Todos', 'Perro', 'Gato', 'Conejo', 'Ave', 'Reptil', 'Otro'];
export const AGE_OPTIONS     = ['Cualquier edad', 'Cachorro (0-6 m)', 'Joven (6m-2a)', 'Adulto (2-7a)', 'Senior (+7a)'];
export const SEX_OPTIONS     = ['Cualquier sexo', 'Macho', 'Hembra'];
export const CITY_OPTIONS    = ['Todas las ciudades', 'Bogotá', 'Medellín', 'Cali', 'Barranquilla', 'Cartagena', 'Bucaramanga', 'Manizales'];

/* ── Datos de ejemplo ── */
const MOCK_PETS: AdoptionPet[] = [
  {
    id: 1, name: 'Luna', species: 'Perro', breed: 'Mestizo', age: '2 años', ageMonths: 24,
    sex: 'Hembra', city: 'Bogotá', size: 'Mediano', emoji: '🐕', color: '#FF9933',
    description: 'Luna es cariñosa, juguetona y se lleva bien con niños. Fue rescatada de la calle y está lista para su hogar definitivo.',
    vaccinated: true, sterilized: true, urgent: false, postedDays: 3,
  },
  {
    id: 2, name: 'Milo', species: 'Gato', breed: 'Persa', age: '1 año', ageMonths: 12,
    sex: 'Macho', city: 'Medellín', size: 'Pequeño', emoji: '🐈', color: '#8B5A2B',
    description: 'Milo es tranquilo y muy cariñoso. Le encanta acurrucarse y ronronear. Ideal para apartamentos.',
    vaccinated: true, sterilized: false, urgent: true, postedDays: 1,
  },
  {
    id: 3, name: 'Kiwi', species: 'Ave', breed: 'Periquito', age: '8 meses', ageMonths: 8,
    sex: 'Macho', city: 'Cali', size: 'Pequeño', emoji: '🦜', color: '#32B5BC',
    description: 'Kiwi canta todo el día y aprende palabras rápido. Muy sociable, busca una familia con paciencia y amor.',
    vaccinated: false, sterilized: false, urgent: false, postedDays: 7,
  },
  {
    id: 4, name: 'Toby', species: 'Perro', breed: 'Labrador', age: '4 años', ageMonths: 48,
    sex: 'Macho', city: 'Bogotá', size: 'Grande', emoji: '🐶', color: '#D97700',
    description: 'Toby es leal, entrenado y adora correr. Necesita espacio y compañía. Su dueño anterior lo entregó por mudanza.',
    vaccinated: true, sterilized: true, urgent: false, postedDays: 12,
  },
  {
    id: 5, name: 'Nala', species: 'Conejo', breed: 'Holland Lop', age: '3 meses', ageMonths: 3,
    sex: 'Hembra', city: 'Barranquilla', size: 'Pequeño', emoji: '🐇', color: '#FFC833',
    description: 'Nala es curiosa y muy tierna. Come bien, está sana y necesita compañía. Lista para ir a casa.',
    vaccinated: false, sterilized: false, urgent: false, postedDays: 5,
  },
  {
    id: 6, name: 'Rex', species: 'Perro', breed: 'Pastor Alemán', age: '5 años', ageMonths: 60,
    sex: 'Macho', city: 'Bucaramanga', size: 'Grande', emoji: '🐕‍🦺', color: '#5C3A1A',
    description: 'Rex fue perro guardián. Es noble con su familia. Requiere dueño con experiencia y patio amplio.',
    vaccinated: true, sterilized: true, urgent: true, postedDays: 0,
  },
  {
    id: 7, name: 'Cleo', species: 'Gato', breed: 'Siamés', age: '6 meses', ageMonths: 6,
    sex: 'Hembra', city: 'Cali', size: 'Pequeño', emoji: '🐱', color: '#FF9933',
    description: 'Cleo es independiente pero muy elegante. Le gustan los espacios tranquilos y los rincones soleados.',
    vaccinated: true, sterilized: false, urgent: false, postedDays: 9,
  },
  {
    id: 8, name: 'Drago', species: 'Reptil', breed: 'Dragón Barbudo', age: '1 año', ageMonths: 14,
    sex: 'Macho', city: 'Medellín', size: 'Pequeño', emoji: '🦎', color: '#3CB878',
    description: 'Drago es dócil y fácil de manejar. Incluye terrario completo. Ideal para amantes de los reptiles.',
    vaccinated: false, sterilized: false, urgent: false, postedDays: 15,
  },
  {
    id: 9, name: 'Bonita', species: 'Perro', breed: 'Beagle', age: '3 años', ageMonths: 36,
    sex: 'Hembra', city: 'Bogotá', size: 'Mediano', emoji: '🐕', color: '#FF9933',
    description: 'Bonita fue rescatada de un criadero. Es juguetona con otros perros y ama los paseos largos.',
    vaccinated: true, sterilized: true, urgent: false, postedDays: 20,
  },
];

@Component({
  selector:    'app-adoption-list',
  standalone:  true,
  imports:     [CommonModule, FormsModule, RouterModule],
  templateUrl: './adoption-list.html',
  styleUrls:   ['./adoption-list.scss'],
})
export class AdoptionList implements OnInit, AfterViewInit, OnDestroy {

  /* ── Opciones de filtros expuestas al template ── */
  readonly speciesOptions = SPECIES_OPTIONS;
  readonly ageOptions     = AGE_OPTIONS;
  readonly sexOptions     = SEX_OPTIONS;
  readonly cityOptions    = CITY_OPTIONS;

  /* ── Estado de filtros ── */
  filterSpecies = signal('Todos');
  filterAge     = signal('Cualquier edad');
  filterSex     = signal('Cualquier sexo');
  filterCity    = signal('Todas las ciudades');
  searchQuery   = signal('');
  sortBy        = signal<'reciente' | 'nombre' | 'edad'>('reciente');

  /* ── Datos ── */
  private allPets = MOCK_PETS;

  /* ── Lista filtrada + ordenada (computed) ── */
  filteredPets = computed(() => {
    const species = this.filterSpecies();
    const age     = this.filterAge();
    const sex     = this.filterSex();
    const city    = this.filterCity();
    const q       = this.searchQuery().toLowerCase().trim();
    const sort    = this.sortBy();

    let list = this.allPets.filter(p => {
      if (species !== 'Todos' && p.species !== species) return false;
      if (sex !== 'Cualquier sexo' && p.sex !== sex)   return false;
      if (city !== 'Todas las ciudades' && p.city !== city) return false;

      if (age !== 'Cualquier edad') {
        const m = p.ageMonths;
        if (age === 'Cachorro (0-6 m)'  && m > 6)    return false;
        if (age === 'Joven (6m-2a)'     && (m <= 6 || m > 24))  return false;
        if (age === 'Adulto (2-7a)'     && (m <= 24 || m > 84)) return false;
        if (age === 'Senior (+7a)'      && m <= 84)  return false;
      }

      if (q) {
        const hay = `${p.name} ${p.species} ${p.breed} ${p.city} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    // Ordenamiento
    if (sort === 'nombre')  list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'edad')    list = [...list].sort((a, b) => a.ageMonths - b.ageMonths);
    if (sort === 'reciente') list = [...list].sort((a, b) => a.postedDays - b.postedDays);

    return list;
  });

  totalCount   = computed(() => this.allPets.length);
  filteredCount = computed(() => this.filteredPets().length);
  hasResults   = computed(() => this.filteredPets().length > 0);
  activeFilters = computed(() =>
    [
      this.filterSpecies() !== 'Todos'              ? this.filterSpecies() : null,
      this.filterAge()     !== 'Cualquier edad'     ? this.filterAge()     : null,
      this.filterSex()     !== 'Cualquier sexo'     ? this.filterSex()     : null,
      this.filterCity()    !== 'Todas las ciudades' ? this.filterCity()    : null,
    ].filter(Boolean)
  );

  /* ── Mascota seleccionada (panel de detalle) ── */
  selectedPet = signal<AdoptionPet | null>(null);

  /* ── Observer ── */
  private observer!: IntersectionObserver;

  ngOnInit(): void {}

  ngAfterViewInit(): void {
    this.initReveal();
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  /* ── Acciones ── */
  onSearchChange(val: string): void { this.searchQuery.set(val); }

  onSpeciesChange(val: string): void { this.filterSpecies.set(val); }
  onAgeChange(val: string):     void { this.filterAge.set(val);     }
  onSexChange(val: string):     void { this.filterSex.set(val);     }
  onCityChange(val: string):    void { this.filterCity.set(val);    }
  onSortChange(val: string):    void { this.sortBy.set(val as any); }

  clearFilters(): void {
    this.filterSpecies.set('Todos');
    this.filterAge.set('Cualquier edad');
    this.filterSex.set('Cualquier sexo');
    this.filterCity.set('Todas las ciudades');
    this.searchQuery.set('');
  }

  openDetail(pet: AdoptionPet): void  { this.selectedPet.set(pet); }
  closeDetail(): void                  { this.selectedPet.set(null); }

  postedLabel(days: number): string {
    if (days === 0) return 'Hoy';
    if (days === 1) return 'Ayer';
    return `Hace ${days} días`;
  }

  /* ── Scroll reveal ── */
  private initReveal(): void {
    this.observer = new IntersectionObserver(
      entries => entries.forEach(e => {
        if (e.isIntersecting) {
          (e.target as HTMLElement).classList.add('visible');
          this.observer.unobserve(e.target);
        }
      }),
      { threshold: 0.10 }
    );
    document.querySelectorAll('.reveal').forEach(el => this.observer.observe(el));
  }

  trackById(_: number, pet: AdoptionPet): number { return pet.id; }
}