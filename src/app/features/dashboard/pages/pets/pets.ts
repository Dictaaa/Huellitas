// src/app/features/dashboard/pages/pets/dashboard-pets.ts
import {
  Component, OnInit, inject, signal, computed
} from '@angular/core';
import { CommonModule }       from '@angular/common';
import { RouterModule }       from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { PetService, Pet, Species, Breed } from '../../../../core/services/pet.service';
import { ConfigService } from '../../../../core/services/config.service';
import Swal from 'sweetalert2';
import { environment } from '../../../../../environments/environment';
import { AuthService } from '../../../../core/services/auth.service';

type ModalMode = 'create' | 'edit';

@Component({
  selector:    'app-dashboard-pets',
  standalone:  true,
  imports:     [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './pets.html',
  styleUrl:    './pets.scss',
})
export class Pets implements OnInit {

  private petService = inject(PetService);
  private fb         = inject(FormBuilder);
  config = inject(ConfigService);
  auth          = inject(AuthService);

  /* ── Estado ── */
  pets        = signal<Pet[]>([]);
  species     = signal<Species[]>([]);
  loading     = signal(true);
  saving      = signal(false);
  deleting    = signal<number | null>(null);
  serverError = signal<string | null>(null);

  /* ── Modal ── */
  modalOpen   = signal(false);
  modalMode   = signal<ModalMode>('create');
  editingPet  = signal<Pet | null>(null);

  /* ── Confirmación borrar ── */
  confirmDelete = signal<Pet | null>(null);

  /* ── Photo preview ── */
  photoPreview  = signal<string | null>(null);
  photoFile     = signal<File | null>(null);

  /* ── Razas filtradas por especie seleccionada ── */
  selectedSpeciesId = signal<number | null>(null);

filteredBreeds = computed(() => {
  const speciesId = this.selectedSpeciesId();

  if (!speciesId) {
    return [];
  }

  const sp = this.species().find(s => s.id === speciesId);

  return sp?.breeds ?? [];
});

  /* ── Formulario ── */
  form!: FormGroup;

  readonly sexOptions = [
    { value: 'male',    label: '♂ Macho'    },
    { value: 'female',  label: '♀ Hembra'   },
    { value: 'unknown', label: '❓ No sé'   },
  ];

  readonly weightUnits = ['kg', 'lb'];

  ngOnInit(): void {
  this.buildForm();
  this.loadData();
  this.config.load();
  this.checkWompiReturn();
}

private checkWompiReturn(): void {
  const url     = new URL(window.location.href);
  const paid    = url.searchParams.get('placa_paid');
  const ref     = localStorage.getItem('huellita_placa_ref');
  const pending = localStorage.getItem('huellita_pet_pending');

  if (paid !== '1' || !ref || !pending) return;

  // Limpiar localStorage y URL
  localStorage.removeItem('huellita_placa_ref');
  localStorage.removeItem('huellita_pet_pending');
  window.history.replaceState({}, '', '/dashboard/mascotas');

  // Recuperar form y crear la mascota con el pago registrado
  this.form.patchValue(JSON.parse(pending));
  this.savePet(ref, 'wompi');
}

  private buildForm(): void {
  this.form = this.fb.group({
    name:             ['', [Validators.required, Validators.minLength(1)]],
    species_id:       ['', Validators.required],
    breed_id:         [''],
    sex:              ['unknown', Validators.required],
    birth_date:       [''],
    color:            [''],
    weight:           [''],
    weight_unit:      ['kg'],
    microchip_number: [''],
    notes:            ['', Validators.maxLength(300)],
  });

  this.form.get('species_id')?.valueChanges.subscribe(value => {

    const speciesId = Number(value);

    this.selectedSpeciesId.set(
      speciesId > 0 ? speciesId : null
    );

    // Limpiar raza
    this.form.get('breed_id')?.setValue('');
  });
}

  private loadData(): void {
    this.loading.set(true);

    this.petService.getSpecies().subscribe({
      next: res => this.species.set(res.data),
      error: () => {},
    });

    this.petService.getMyPets().subscribe({
      next:  res => { this.pets.set(res.data); this.loading.set(false); },
      error: ()  => this.loading.set(false),
    });
  }

  /* ── Helpers ── */
  f(field: string) { return this.form.get(field); }

  isInvalid(field: string) {
    const c = this.f(field);
    return c?.invalid && (c.dirty || c.touched);
  }

  getPetEmoji(pet: Pet): string {
    const name = pet.species?.name?.toLowerCase() ?? '';
    if (name.includes('gato'))   return '🐈';
    if (name.includes('conejo')) return '🐇';
    if (name.includes('ave'))    return '🦜';
    if (name.includes('reptil')) return '🦎';
    return '🐕';
  }

  getStatusLabel(pet: Pet): string {
    return pet.status_id === 2 ? 'Perdida' : 'Activa';
  }

  get notesLength(): number {
    return this.f('notes')?.value?.length ?? 0;
  }

  /* ── Foto ── */
  onPhotoChange(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.photoFile.set(file);
    const reader = new FileReader();
    reader.onload = e => this.photoPreview.set(e.target?.result as string);
    reader.readAsDataURL(file);
  }

  clearPhoto(): void {
    this.photoFile.set(null);
    this.photoPreview.set(null);
  }

  /* ── Abrir modal crear ── */
  openCreate(): void {
  this.modalMode.set('create');
  this.editingPet.set(null);

  this.selectedSpeciesId.set(null);

  this.form.reset({
    sex: 'unknown',
    weight_unit: 'kg'
  });

  this.photoPreview.set(null);
  this.photoFile.set(null);
  this.serverError.set(null);

  this.modalOpen.set(true);
}

  /* ── Abrir modal editar ── */
  openEdit(pet: Pet): void {
  this.modalMode.set('edit');
  this.editingPet.set(pet);
  this.serverError.set(null);

  this.photoPreview.set(pet.photo_url ?? null);
  this.photoFile.set(null);

  this.selectedSpeciesId.set(pet.species_id);

  this.form.patchValue({
    name:             pet.name,
    species_id:       pet.species_id,
    breed_id:         pet.breed_id ?? '',
    sex:              pet.sex,
    birth_date:       pet.birth_date ? pet.birth_date.substring(0, 10) : '',
    color:            pet.color ?? '',
    weight:           pet.weight ?? '',
    weight_unit:      pet.weight_unit,
    microchip_number: pet.microchip_number ?? '',
    notes:            pet.notes ?? '',
  });

  this.modalOpen.set(true);
}

  closeModal(): void { this.modalOpen.set(false); }

  async submit(): Promise<void> {
  this.form.markAllAsTouched();
  if (this.form.invalid) return;

  const placa = this.config.placa;

  if (
    this.modalMode() === 'create' &&
    placa?.enabled &&
    placa.price > 0
  ) {
    await this.mostrarPagoPlaca();
    return;
  }

  await this.savePet(null, null);
}

private async mostrarPagoPlaca(): Promise<void> {
  const placa = this.config.placa!;
  const isProd = environment.production;

  const { value: opcion } = await Swal.fire({
    title: '🏷️ Pago de placa física',
    html: `
      <div style="font-family:'Inter',sans-serif">

        <p style="font-size:14px;color:#64748B;margin:0 0 16px;line-height:1.6">
          Cada mascota incluye una placa metálica con QR grabado,
          resistente al agua. Envío a todo Colombia en
          <strong>${placa.shipping_days} días hábiles</strong>.
        </p>

        <!-- Resumen de precio -->
        <div style="background:#FFF5E0;border:1.5px solid rgba(255,153,51,.3);
                    border-radius:14px;padding:16px;margin-bottom:16px">
          <p style="font-size:12px;font-weight:700;color:#8A8078;
                    text-transform:uppercase;letter-spacing:.5px;margin:0 0 4px">
            Pago único por placa
          </p>
          <p style="font-size:30px;font-weight:800;color:#FF9933;
                    margin:0;line-height:1">
            ${this.config.formatPlacaPrice()}
          </p>
          <p style="font-size:12px;color:#C8C3BB;margin:6px 0 0">
            No se cobra de nuevo a menos que pierdas la placa
          </p>
        </div>

        <!-- Botón WOMPI -->
        <button id="swal-wompi-btn"
          style="width:100%;padding:14px 20px;background:#00B1EB;color:white;
                 border:none;border-radius:50px;font-size:15px;font-weight:700;
                 cursor:pointer;display:flex;align-items:center;
                 justify-content:center;gap:10px;margin-bottom:10px;
                 font-family:inherit">
          <span style="width:26px;height:26px;background:white;color:#00B1EB;
                       border-radius:50%;display:inline-flex;align-items:center;
                       justify-content:center;font-weight:800;font-size:13px;
                       flex-shrink:0">W</span>
          Pagar con WOMPI
          <span style="margin-left:auto;font-size:13px;opacity:.85">
            ${this.config.formatPlacaPrice()}
          </span>
        </button>

        ${!isProd ? `
        <!-- Simular (solo DEV) -->
        <button id="swal-sim-btn"
          style="width:100%;padding:12px 20px;background:#F1F5F9;color:#1E293B;
                 border:2px dashed #94A3B8;border-radius:50px;font-size:13px;
                 font-weight:600;cursor:pointer;font-family:inherit;
                 margin-bottom:10px">
          🧪 Simular pago (DEV)
        </button>
        ` : ''}

        <!-- Pagar después -->
        <button id="swal-later-btn"
          style="width:100%;padding:10px 20px;background:none;color:#94A3B8;
                 border:none;font-size:13px;cursor:pointer;font-family:inherit">
          Pagar después
        </button>

      </div>
    `,
    showConfirmButton:  false,
    showCloseButton:    true,
    allowOutsideClick:  true,
    customClass: { popup: 'swal-placa-popup' },
    didOpen: () => {
      // WOMPI
      document.getElementById('swal-wompi-btn')?.addEventListener('click', () => {
        Swal.close();
        this.pagarConWompi();
      });

      // Simular (DEV)
      document.getElementById('swal-sim-btn')?.addEventListener('click', async () => {
        Swal.close();
        await this.savePet(`SIM-PLACA-${Date.now()}`, 'simulado');
      });

      // Pagar después
      document.getElementById('swal-later-btn')?.addEventListener('click', async () => {
        Swal.close();
        await this.savePet(null, null);
      });
    },
  });
}

private pagarConWompi(): void {
  const user  = this.auth.currentUser();
  const placa = this.config.placa;
  if (!user || !placa) return;

  const reference = `PLACA-${user.id}-${Date.now()}`;

  // Guardar referencia y datos del form para recuperar al volver
  localStorage.setItem('huellita_placa_ref',     reference);
  localStorage.setItem('huellita_pet_pending',   JSON.stringify(this.form.value));
  localStorage.setItem('huellita_pet_photo_mode', this.modalMode());

  const params = new URLSearchParams({
    'public-key':          (environment as any).wompiPublicKey ?? '',
    currency:              'COP',
    'amount-in-cents':     String(placa.price * 100),
    reference,
    'redirect-url':        `${window.location.origin}/dashboard/mascotas?placa_paid=1`,
    'customer-data:email': user.email,
    'customer-data:full-name': `${user.first_name} ${user.last_name}`,
  });

  window.location.href = `https://checkout.wompi.co/p/?${params.toString()}`;
}

async savePet(
  placaTransactionId: string | null,
  placaProvider:      string | null
): Promise<void> {
  this.saving.set(true);
  this.serverError.set(null);

  const fd = new FormData();
  Object.entries(this.form.value).forEach(([key, val]) => {
    if (val !== null && val !== undefined && val !== '') {
      fd.append(key, String(val));
    }
  });

  if (this.photoFile())      fd.append('photo', this.photoFile()!);
  if (placaTransactionId) {
    fd.append('placa_transaction_id', placaTransactionId);
    fd.append('placa_payment_provider', placaProvider ?? 'wompi');
  }

  const request = this.modalMode() === 'create'
    ? this.petService.createPet(fd)
    : this.petService.updatePet(this.editingPet()!.id, fd);

  request.subscribe({
    next: () => {
      this.saving.set(false);
      this.closeModal();
      this.loadData();

      Swal.fire({
        title:             `¡${this.form.value.name} registrado! 🐾`,
        text:              placaTransactionId
          ? 'Tu QR ya está activo. La placa llegará en los próximos días.'
          : 'Tu QR ya está activo. Puedes pagar la placa cuando quieras.',
        icon:              'success',
        confirmButtonText: '¡Listo!',
        confirmButtonColor:'#FF9933',
        timer:             4000,
        timerProgressBar:  true,
      });
    },
    error: err => {
      this.saving.set(false);
      this.serverError.set(err?.error?.message || 'Error al guardar.');
    },
  });
}

  /* ── Eliminar ── */
  askDelete(pet: Pet): void  { this.confirmDelete.set(pet); }
  cancelDelete(): void       { this.confirmDelete.set(null); }

  confirmDel(): void {
    const pet = this.confirmDelete();
    if (!pet) return;
    this.deleting.set(pet.id);

    this.petService.deletePet(pet.id).subscribe({
      next: () => {
        this.deleting.set(null);
        this.confirmDelete.set(null);
        this.pets.update(list => list.filter(p => p.id !== pet.id));
      },
      error: err => {
        this.deleting.set(null);
        this.confirmDelete.set(null);
        alert(err?.error?.message || 'Error al eliminar');
      },
    });
  }

  /* ── Reportar perdida / recuperada ── */
  toggleLost(pet: Pet): void {
    if (pet.status_id === 2) {
      this.petService.markFound(pet.id).subscribe({
        next: () => this.loadData(),
      });
    } else {
      if (confirm(`¿Reportar a ${pet.name} como perdido?`)) {
        this.petService.reportLost(pet.id, { lost_at: new Date() }).subscribe({
          next: () => this.loadData(),
        });
      }
    }
  }
}