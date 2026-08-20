// src/app/core/services/api.endpoints.ts

import { environment } from '../../../environments/environment';
 
const BASE = `${environment.apiUrl}/api/v1`;

export const API = {

  // ── Auth ────────────────────────────────────────────────
  AUTH: {
    REGISTER:        `${BASE}/auth/register`,
    LOGIN:           `${BASE}/auth/login`,
    LOGOUT:          `${BASE}/auth/logout`,
    REFRESH:         `${BASE}/auth/refresh`,
    ME:              `${BASE}/auth/me`,
    CHANGE_PASSWORD: `${BASE}/auth/change-password`,
  },

  // ── Usuario ─────────────────────────────────────────────
  USER: {
    PROFILE:         `${BASE}/profile`,
    ADMIN_LIST:      `${BASE}/admin/users`,
    ADMIN_BY_ID:     (id: number)     => `${BASE}/admin/users/${id}`,
    ADMIN_STATUS:    (id: number)     => `${BASE}/admin/users/${id}/status`,
  },

  // ── Catálogos ───────────────────────────────────────────
  CATALOG: {
    SPECIES:         `${BASE}/species`,
  },

  // ── Mascotas ────────────────────────────────────────────
  PETS: {
    LIST:            `${BASE}/pets`,
    CREATE:          `${BASE}/pets`,
    BY_ID:           (id: number)     => `${BASE}/pets/${id}`,
    PRIVACY:         (id: number)     => `${BASE}/pets/${id}/privacy`,
  },

  // ── Placas QR ───────────────────────────────────────────
  TAGS: {
    GET:             (petId: number)  => `${BASE}/pets/${petId}/tag`,
    ASSIGN:          (petId: number)  => `${BASE}/pets/${petId}/tag/assign`,
    RELEASE:         (petId: number)  => `${BASE}/pets/${petId}/tag`,
    SCANS:           (petId: number)  => `${BASE}/pets/${petId}/tag/scans`,
    BATCH:           `${BASE}/admin/tags/batch`,
  },

  // ── Perfil público QR ───────────────────────────────────
  PUBLIC: {
    PROFILE:         (code: string)   => `${BASE}/p/${code}`,
    REPORT_FOUND:    (code: string)   => `${BASE}/p/${code}/found`,
  },

  // ── Planes y suscripciones ──────────────────────────────
  PLANS:            `${BASE}/plans`,
  SUBSCRIPTIONS: {
    ME:              `${BASE}/subscriptions/me`,
    CREATE:          `${BASE}/subscriptions`,
    CANCEL:          `${BASE}/subscriptions/cancel`,
    ADMIN_LIST:      `${BASE}/admin/subscriptions`,
  },

  // ── Mascotas perdidas ───────────────────────────────────
  LOST: {
    LIST_PUBLIC:     `${BASE}/lost-pets`,
    REPORT:          (petId: number)  => `${BASE}/pets/${petId}/lost`,
    MARK_FOUND:      (petId: number)  => `${BASE}/pets/${petId}/found`,
    HISTORY:         (petId: number)  => `${BASE}/pets/${petId}/lost-reports`,
  },

  // ── Historial médico ────────────────────────────────────
  MEDICAL: {
    RECORDS:         (petId: number)  => `${BASE}/pets/${petId}/medical-records`,
    VACCINATIONS:    (petId: number)  => `${BASE}/pets/${petId}/vaccinations`,
    VACCINATION:     (petId: number, vaccId: number) => `${BASE}/pets/${petId}/vaccinations/${vaccId}`,
    ALERTS:          (petId: number)  => `${BASE}/pets/${petId}/medical-alerts`,
    ALERT:           (petId: number, alertId: number) => `${BASE}/pets/${petId}/medical-alerts/${alertId}`,
    WEIGHTS:         (petId: number)  => `${BASE}/pets/${petId}/weights`,
    DOCUMENTS:       (petId: number)  => `${BASE}/pets/${petId}/medical-documents`,
    DOCUMENT:        (petId: number, docId: number) => `${BASE}/pets/${petId}/medical-documents/${docId}`,
  },

  // ── Adopciones ──────────────────────────────────────────
  ADOPTIONS: {
    LIST:            `${BASE}/adoptions`,
    CREATE:          `${BASE}/adoptions`,
    BY_ID:           (id: number)     => `${BASE}/adoptions/${id}`,
    APPLY:           (id: number)     => `${BASE}/adoptions/${id}/apply`,
    APPLICATIONS:    (id: number)     => `${BASE}/adoptions/${id}/applications`,
    REVIEW:          (id: number, appId: number) => `${BASE}/adoptions/${id}/applications/${appId}`,
  },

  // ── Recordatorios ───────────────────────────────────────
  REMINDERS: {
    LIST:            `${BASE}/reminders`,
    CREATE:          `${BASE}/reminders`,
    BY_ID:           (id: number)     => `${BASE}/reminders/${id}`,
    DISMISS:         (id: number)     => `${BASE}/reminders/${id}/dismiss`,
  },

  // ── Organizaciones ──────────────────────────────────────
  ORGANIZATIONS: {
    CREATE:          `${BASE}/organizations`,
    MY_ORGS:         `${BASE}/organizations/me`,
    ADD_MEMBER:      (orgId: number)  => `${BASE}/organizations/${orgId}/members`,
    CLINIC_ACCESS:   (petId: number)  => `${BASE}/pets/${petId}/clinic-access`,
    REVOKE_ACCESS:   (petId: number, orgId: number) => `${BASE}/pets/${petId}/clinic-access/${orgId}`,
  },

} as const;