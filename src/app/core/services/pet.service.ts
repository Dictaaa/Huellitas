// src/app/core/services/pet.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient }         from '@angular/common/http';
import { tap }                from 'rxjs';
import { API }                from './api.endpoints';

/* ── Interfaces ─────────────────────────────────────────── */
export interface Species {
  id:     number;
  name:   string;
  breeds?: Breed[];
}

export interface Breed {
  id:   number;
  name: string;
}

export interface Pet {
  id:                    number;
  name:                  string;
  sex:                   'male' | 'female' | 'unknown';
  birth_date?:           string;
  color?:                string;
  weight?:               number;
  weight_unit:           'kg' | 'lb';
  microchip_number?:     string;
  photo_url?:            string;
  notes?:                string;
  status_id:             number;
  active:                boolean;
  species_id:            number;
  breed_id?:             number;
  species?:              Species;
  breed?:                Breed;
  tag?:                  { public_code: string; qr_token: string };
  privacySettings?:      any;
}

export interface CreatePetPayload {
  name:                  string;
  species_id:            number;
  breed_id?:             number;
  sex:                   string;
  birth_date?:           string;
  color?:                string;
  weight?:               number;
  weight_unit?:          string;
  microchip_number?:     string;
  notes?:                string;
}

/* ── Servicio ───────────────────────────────────────────── */
@Injectable({ providedIn: 'root' })
export class PetService {

  private http = inject(HttpClient);

  /* ── Catálogos ── */
  getSpecies() {
    return this.http.get<{ data: Species[] }>(API.CATALOG.SPECIES);
  }

  /* ── CRUD mascotas ── */
  getMyPets() {
    return this.http.get<{ data: Pet[] }>(API.PETS.LIST);
  }

  getPet(id: number) {
    return this.http.get<{ data: Pet }>(API.PETS.BY_ID(id));
  }

  createPet(payload: FormData) {
    return this.http.post<{ data: Pet; message: string }>(API.PETS.CREATE, payload);
  }

  updatePet(id: number, payload: FormData) {
    return this.http.patch<{ data: Pet; message: string }>(API.PETS.BY_ID(id), payload);
  }

  deletePet(id: number) {
    return this.http.delete<{ message: string }>(API.PETS.BY_ID(id));
  }

  /* ── Placa QR ── */
  getTag(petId: number) {
    return this.http.get<{ data: any }>(API.TAGS.GET(petId));
  }

  assignTag(petId: number, public_code: string) {
    return this.http.post<{ data: any; message: string }>(
      API.TAGS.ASSIGN(petId), { public_code }
    );
  }

  /* ── Perdida ── */
  reportLost(petId: number, body: any) {
    return this.http.post<{ message: string }>(API.LOST.REPORT(petId), body);
  }

  markFound(petId: number) {
    return this.http.post<{ message: string }>(API.LOST.MARK_FOUND(petId), {});
  }
}