// src/app/core/services/public-pet.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient }         from '@angular/common/http';
import { API }                from './api.endpoints';

export interface PublicProfile {
  is_lost:       boolean;
  name?:         string;
  photo?:        string;
  species?:      string;
  breed?:        string;
  age?:          string;
  weight?:       string;
  owner_name?:   string;
  owner_phone?:  string;
  city?:         string;
  allow_whatsapp:        boolean;
  allow_call:            boolean;
  allow_location_report: boolean;
  whatsapp_url?:         string;
  medical_alerts?:       { title: string; severity: string }[];
  lost_report?: {
    lost_at:            string;
    last_seen_location: string;
    contact_name:       string;
    contact_phone:      string;
  } | null;
}

export interface FoundReportPayload {
  finder_name?:    string;
  finder_phone?:   string;
  finder_message?: string;
  found_location?: string;
}

@Injectable({ providedIn: 'root' })
export class PublicPetService {

  private http = inject(HttpClient);

  getProfile(code: string) {
    return this.http.get<{ data: PublicProfile }>(API.PUBLIC.PROFILE(code));
  }

  reportFound(code: string, payload: FoundReportPayload) {
    return this.http.post<{ message: string }>(API.PUBLIC.REPORT_FOUND(code), payload);
  }
}