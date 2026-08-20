// src/app/features/dashboard/pages/profile/dashboard-profile.ts
import {
  Component, OnInit, inject, signal
} from '@angular/core';
import { CommonModule }  from '@angular/common';
import { RouterModule }  from '@angular/router';
import {
  ReactiveFormsModule, FormBuilder,
  FormGroup, Validators, AbstractControl,
} from '@angular/forms';
import { AuthService }  from '../../../../core/services/auth.service';
import { UserService }  from '../../../../core/services/user.service';

type ActiveTab = 'info' | 'password' | 'danger';

function passwordMatch(g: AbstractControl) {
  return g.get('new_password')?.value === g.get('confirm_password')?.value
    ? null : { mismatch: true };
}

const CITY_LIST = [
  'Bogotá','Medellín','Cali','Barranquilla',
  'Cartagena','Bucaramanga','Manizales','Otra',
];

@Component({
  selector:    'app-dashboard-profile',
  standalone:  true,
  imports:     [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './profile.html',
  styleUrl:    './profile.scss',
})
export class Profile implements OnInit {

  auth        = inject(AuthService);
  userService = inject(UserService);
  fb          = inject(FormBuilder);

  readonly cityList = CITY_LIST;

  activeTab   = signal<ActiveTab>('info');
  savingInfo  = signal(false);
  savingPass  = signal(false);
  infoSuccess = signal<string | null>(null);
  passSuccess = signal<string | null>(null);
  infoError   = signal<string | null>(null);
  passError   = signal<string | null>(null);
  showCurrent = signal(false);
  showNew     = signal(false);
  showConfirm = signal(false);

  /* ── Confirmación borrar cuenta ── */
  deleteConfirmOpen = signal(false);
  deleteInput       = signal('');
  deletingAccount   = signal(false);

  infoForm!:     FormGroup;
  passwordForm!: FormGroup;

  get user() { return this.auth.currentUser(); }

  get initials(): string {
    const u = this.user;
    if (!u) return '?';
    return `${u.first_name[0]}${u.last_name[0]}`.toUpperCase();
  }

  ngOnInit(): void {
    this.buildForms();
    this.loadProfile();
  }

  private buildForms(): void {
    this.infoForm = this.fb.group({
      first_name: ['', [Validators.required, Validators.minLength(2)]],
      last_name:  ['', [Validators.required, Validators.minLength(2)]],
      phone:      ['', [Validators.pattern(/^[0-9]{10}$/)]],
      city:       [''],
    });

    this.passwordForm = this.fb.group({
      current_password: ['', [Validators.required, Validators.minLength(8)]],
      new_password:     ['', [Validators.required, Validators.minLength(8)]],
      confirm_password: ['', Validators.required],
    }, { validators: passwordMatch });
  }

  private loadProfile(): void {
    const u = this.user;
    if (!u) return;
    this.infoForm.patchValue({
      first_name: u.first_name,
      last_name:  u.last_name,
      phone:      u.phone   ?? '',
      city:       u.city    ?? '',
    });
  }

  /* ── Helpers ── */
  fi(f: string) { return this.infoForm.get(f); }
  fp(f: string) { return this.passwordForm.get(f); }

  isInfoInvalid(f: string) {
    const c = this.fi(f);
    return c?.invalid && (c.dirty || c.touched);
  }

  isPassInvalid(f: string) {
    const c = this.fp(f);
    return c?.invalid && (c.dirty || c.touched);
  }

  get passwordMismatch() {
    return this.passwordForm.hasError('mismatch') &&
           this.fp('confirm_password')?.touched;
  }

  setTab(tab: ActiveTab): void {
    this.activeTab.set(tab);
    this.infoSuccess.set(null);
    this.passSuccess.set(null);
    this.infoError.set(null);
    this.passError.set(null);
  }

  /* ── Guardar info ── */
  saveInfo(): void {
    this.infoForm.markAllAsTouched();
    if (this.infoForm.invalid) return;

    this.savingInfo.set(true);
    this.infoError.set(null);
    this.infoSuccess.set(null);

    this.userService.updateProfile(this.infoForm.value).subscribe({
      next: res => {
        this.savingInfo.set(false);
        this.infoSuccess.set('Perfil actualizado correctamente ✅');
        setTimeout(() => this.infoSuccess.set(null), 3000);
      },
      error: err => {
        this.savingInfo.set(false);
        this.infoError.set(err?.error?.message || 'Error al guardar');
      },
    });
  }

  /* ── Cambiar contraseña ── */
  savePassword(): void {
    this.passwordForm.markAllAsTouched();
    if (this.passwordForm.invalid) return;

    this.savingPass.set(true);
    this.passError.set(null);
    this.passSuccess.set(null);

    const { current_password, new_password } = this.passwordForm.value;

    this.userService.changePassword(current_password, new_password).subscribe({
      next: () => {
        this.savingPass.set(false);
        this.passSuccess.set('Contraseña actualizada correctamente ✅');
        this.passwordForm.reset();
        setTimeout(() => this.passSuccess.set(null), 3000);
      },
      error: err => {
        this.savingPass.set(false);
        this.passError.set(err?.error?.message || 'Error al cambiar contraseña');
      },
    });
  }

  /* ── Borrar cuenta ── */
  get canDelete(): boolean {
    return this.deleteInput().trim().toLowerCase() === 'eliminar';
  }

  deleteAccount(): void {
    if (!this.canDelete) return;
    this.deletingAccount.set(true);

    this.userService.deleteAccount().subscribe({
      next: () => {
        this.auth.logout();
      },
      error: err => {
        this.deletingAccount.set(false);
        alert(err?.error?.message || 'Error al eliminar la cuenta');
      },
    });
  }
}