// src/app/features/auth/pages/register/register.ts
import {
  Component, OnInit, signal, computed, inject
} from '@angular/core';
import { CommonModule }        from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import {
  ReactiveFormsModule, FormBuilder,
  FormGroup, Validators, AbstractControl,
} from '@angular/forms';
import { AuthService } from '../../../../core/services/auth.service';

export type Step = 1 | 2 | 3;

const CITY_LIST    = ['Bogotá','Medellín','Cali','Barranquilla','Cartagena','Bucaramanga','Manizales','Otra'];

function passwordMatch(group: AbstractControl) {
  return group.get('password')?.value === group.get('confirmPassword')?.value
    ? null : { passwordMismatch: true };
}

@Component({
  selector:    'app-register',
  standalone:  true,
  imports:     [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './register.html',
  styleUrl:    './register.scss',
})
export class Register implements OnInit {

  private fb          = inject(FormBuilder);
  private authService = inject(AuthService);
  private router      = inject(Router);

  readonly cityList = CITY_LIST;

  currentStep  = signal<Step>(1);
  loading      = signal(false);
  showPass     = signal(false);
  showConfirm  = signal(false);
  serverError  = signal<string | null>(null);

  progress = computed(() => this.currentStep() === 1 ? 50 : 100);

  form!: FormGroup;

  ngOnInit(): void {
    this.form = this.fb.group({
      first_name:      ['', [Validators.required, Validators.minLength(2)]],
      last_name:       ['', [Validators.required, Validators.minLength(2)]],
      email:           ['', [Validators.required, Validators.email]],
      phone:           ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
      city:            ['', Validators.required],
      password:        ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required],
      terms:           [false, Validators.requiredTrue],
    }, { validators: passwordMatch });
  }

  /* ── Helpers de validación ── */
  f(field: string) { return this.form.get(field); }

  isInvalid(field: string) {
    const c = this.f(field);
    return c?.invalid && (c.dirty || c.touched);
  }

  get passwordMismatch() {
    return this.form.hasError('passwordMismatch') && this.f('confirmPassword')?.touched;
  }

  /* ── Paso 1: validar y pasar al resumen ── */
  goToStep2(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.serverError.set(null);
    this.currentStep.set(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  backToStep1(): void {
    this.currentStep.set(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ── Submit → llama al backend ── */
  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.serverError.set(null);

    const { first_name, last_name, email, phone, city, password } = this.form.value;

    this.authService.register({ first_name, last_name, email, phone, city, password })
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.currentStep.set(3);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
        error: (err) => {
          this.loading.set(false);
          this.serverError.set(
            err?.error?.message || 'Error al crear la cuenta. Intenta de nuevo.'
          );
        },
      });
  }

  goToDashboard(): void {
    this.router.navigate(['/dashboard']);
  }

  togglePass():    void { this.showPass.update(v => !v);    }
  toggleConfirm(): void { this.showConfirm.update(v => !v); }
}