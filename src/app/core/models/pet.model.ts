// src/app/core/models/pet.model.ts

export interface Pet {
  id:          number;
  token:       string;      // UUID único — codificado en el QR
  name:        string;
  species:     string;
  breed:       string;
  age:         string;
  ageMonths:   number;
  sex:         'Macho' | 'Hembra';
  size:        'Pequeño' | 'Mediano' | 'Grande';
  color:       string;
  emoji:       string;
  description: string;
  city:        string;

  // Salud
  vaccinated:  boolean;
  sterilized:  boolean;
  bloodType:   string;
  weight:      string;

  // Estado
  isLost:      boolean;
  lostSince?:  string;      // fecha ISO si está perdido
  lostZone?:   string;      // barrio/zona donde se perdió

  // Dueño (info visible al público mínima)
  owner: {
    name:      string;
    phone:     string;      // para WhatsApp y llamada
    hidePhone: boolean;     // si true, solo muestra botón sin mostrar el número
  };

  // Metadatos
  qrUrl:       string;      // URL completa codificada en el QR: /p/:token
  createdAt:   string;
}

/* ─── Mock de una mascota (para desarrollo) ─── */
export const MOCK_PET: Pet = {
  id:          1,
  token:       'a3f8c21d-4e7b-4b0a-9d12-f1e2c3d4e5f6',
  name:        'Max',
  species:     'Perro',
  breed:       'Golden Retriever',
  age:         '3 años',
  ageMonths:   36,
  sex:         'Macho',
  size:        'Grande',
  color:       '#FF9933',
  emoji:       '🐕',
  description: 'Max es muy amigable y obediente. Le encanta jugar con niños y correr en el parque. Si lo encontraste, por favor contáctanos — es muy especial para nuestra familia.',
  city:        'Bogotá',
  vaccinated:  true,
  sterilized:  false,
  bloodType:   'DEA 1.1+',
  weight:      '32 kg',
  isLost:      false,
  owner: {
    name:      'Carlos Jiménez',
    phone:     '573001234567',
    hidePhone: false,
  },
  qrUrl:       '/p/a3f8c21d-4e7b-4b0a-9d12-f1e2c3d4e5f6',
  createdAt:   '2024-03-15T00:00:00Z',
};