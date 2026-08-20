// src/app/core/services/adoption.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { API } from './api.endpoints';

export interface AdoptionListing {
  id:              number;
  pet_name:        string;
  pet_sex?:        string;
  pet_age_months?: number;
  pet_description?:string;
  photo_urls?:     string[];
  vaccinated:      boolean;
  sterilized:      boolean;
  city?:           string;
  published_at?:   string;
  species?:        { id: number; name: string };
  organization?:   { name: string; city: string };
  status?:         { name: string };
}

export interface AdoptionFilters {
  species_id?: number;
  city?:       string;
  page?:       number;
  limit?:      number;
}

export interface AdoptionResponse {
  total: number;
  page:  number;
  pages: number;
  data:  AdoptionListing[];
}

@Injectable({ providedIn: 'root' })
export class AdoptionService {

  private http = inject(HttpClient);

  getListings(filters: AdoptionFilters = {}) {
    let params = new HttpParams();
    if (filters.species_id) params = params.set('species_id', filters.species_id);
    if (filters.city)       params = params.set('city', filters.city);
    if (filters.page)       params = params.set('page', filters.page);
    if (filters.limit)      params = params.set('limit', filters.limit ?? 12);
    return this.http.get<AdoptionResponse>(API.ADOPTIONS.LIST, { params });
  }

  getListing(id: number) {
    return this.http.get<{ data: AdoptionListing }>(API.ADOPTIONS.BY_ID(id));
  }

  apply(id: number, message?: string) {
    return this.http.post<{ message: string }>(API.ADOPTIONS.APPLY(id), { message });
  }
}