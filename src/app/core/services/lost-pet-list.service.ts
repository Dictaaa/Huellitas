// src/app/core/services/lost-pet-list.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { API } from './api.endpoints';

export interface LostPetReport {
  id:                 number;
  lost_at:            string;
  last_seen_location?:string;
  contact_phone?:     string;
  contact_name?:      string;
  description?:       string;
  status:             string;
  pet: {
    id:        number;
    name:      string;
    photo_url?:string;
    color?:    string;
    species?:  { id: number; name: string };
    breed?:    { name: string };
  };
}

export interface LostFilters {
  species_id?: number;
  city?:       string;
  page?:       number;
  limit?:      number;
}

export interface LostResponse {
  total: number;
  page:  number;
  pages: number;
  data:  LostPetReport[];
}

@Injectable({ providedIn: 'root' })
export class LostPetListService {

  private http = inject(HttpClient);

  getLostPets(filters: LostFilters = {}) {
    let params = new HttpParams();
    if (filters.species_id) params = params.set('species_id', filters.species_id);
    if (filters.city)       params = params.set('city', filters.city);
    if (filters.page)       params = params.set('page', filters.page ?? 1);
    if (filters.limit)      params = params.set('limit', filters.limit ?? 12);
    return this.http.get<LostResponse>(API.LOST.LIST_PUBLIC, { params });
  }
}