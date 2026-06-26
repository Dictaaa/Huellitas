// src/app/core/services/pet.service.ts
// Versión SIN backend — funciona 100% con mocks locales.
// Cuando tengas el backend, solo cambia useMock a false.

import { Injectable }        from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { delay }             from 'rxjs/operators';
import { Pet }               from '../models/pet.model';

/* ── Banco de mascotas de prueba ──────────────────────────────────── */
const MOCK_DB: Pet[] = [
  {
    id: 1,
    token: 'token-max-001',
    name: 'Max',
    species: 'Perro',
    breed: 'Golden Retriever',
    age: '3 años', ageMonths: 36,
    sex: 'Macho', size: 'Grande',
    color: '#FF9933', emoji: '🐕',
    description: 'Max es muy amigable y obediente. Le encanta jugar con niños y correr en el parque. Si lo encontraste, por favor contáctanos.',
    city: 'Bogotá',
    vaccinated: true, sterilized: false,
    bloodType: 'DEA 1.1+', weight: '32 kg',
    isLost: false,
    owner: { name: 'Carlos Jiménez', phone: '573001234567', hidePhone: false },
    qrUrl: '/p/token-max-001',
    createdAt: '2024-03-15T00:00:00Z',
  },
  {
    id: 2,
    token: 'token-luna-002',
    name: 'Luna',
    species: 'Perro',
    breed: 'Mestizo',
    age: '2 años', ageMonths: 24,
    sex: 'Hembra', size: 'Mediano',
    color: '#8B5A2B', emoji: '🐕',
    description: 'Luna es cariñosa y se lleva bien con niños. Fue rescatada de la calle. ¡Por favor avisa si la encontraste!',
    city: 'Medellín',
    vaccinated: true, sterilized: true,
    bloodType: '', weight: '18 kg',
    isLost: true,
    lostSince: '2025-06-10T00:00:00Z',
    lostZone: 'Laureles',
    owner: { name: 'María García', phone: '573109876543', hidePhone: false },
    qrUrl: '/p/token-luna-002',
    createdAt: '2024-01-20T00:00:00Z',
  },
  {
    id: 3,
    token: 'token-milo-003',
    name: 'Milo',
    species: 'Gato',
    breed: 'Persa',
    age: '1 año', ageMonths: 12,
    sex: 'Macho', size: 'Pequeño',
    color: '#32B5BC', emoji: '🐈',
    description: 'Milo es tranquilo y muy cariñoso. Le encanta acurrucarse. Ideal para apartamento.',
    city: 'Cali',
    vaccinated: true, sterilized: true,
    bloodType: '', weight: '4 kg',
    isLost: false,
    owner: { name: 'Sofía Ríos', phone: '573205551234', hidePhone: false },
    qrUrl: '/p/token-milo-003',
    createdAt: '2024-06-01T00:00:00Z',
  },
];

/* ─────────────────────────────────────────────────────────────────── */

@Injectable({ providedIn: 'root' })
export class PetService {

  /** Cambia a false cuando tengas el backend listo */
  private useMock = true;

  getByToken(tokenOrId: string): Observable<Pet> {
    if (this.useMock) {
      const pet =
        MOCK_DB.find(p => p.token === tokenOrId) ||
        MOCK_DB.find(p => String(p.id) === tokenOrId);

      if (pet) return of({ ...pet }).pipe(delay(500));

      return throwError(() => ({ status: 404, message: 'Mascota no encontrada' }))
        .pipe(delay(500)) as any;
    }

    // Producción — descomenta cuando tengas la API:
    // return this.http.get<Pet>(`${environment.apiUrl}/api/pets/public/${tokenOrId}`);
    return throwError(() => new Error('Backend no configurado'));
  }

  registerScan(token: string): void {
    console.log(`[Huellita] QR escaneado: ${token}`);
  }
}