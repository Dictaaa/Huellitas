import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule }                       from '@angular/common';
import { RouterModule, Router }               from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector:    'app-login',
  standalone:  true,
  imports:     [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl:    './login.scss',
})
export class Login implements OnInit {

  private fb          = inject(FormBuilder);
  private authService = inject(AuthService);
  private router      = inject(Router);

  form!:       FormGroup;
  loading      = signal(false);
  showPass     = signal(false);
  serverError  = signal<string | null>(null);

  ngOnInit(): void {
  if (this.authService.isLoggedIn()) {
    // login.ts, home.ts, register.ts
this.router.navigate([this.authService.getHomeRoute()]);
    return;
  }

  this.form = this.fb.group({
    email:    ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });
}

  f(field: string) { return this.form.get(field); }

  isInvalid(field: string) {
    const c = this.f(field);
    return c?.invalid && (c.dirty || c.touched);
  }

  togglePass(): void { this.showPass.update(v => !v); }

  submit(): void {
  this.form.markAllAsTouched();
  if (this.form.invalid) return;

  this.loading.set(true);
  this.serverError.set(null);

  this.authService.login(this.form.value).subscribe({
    next: () => {
      this.loading.set(false);

      // login.ts, home.ts, register.ts
this.router.navigate([this.authService.getHomeRoute()]);
    },
    error: (err) => {
      this.loading.set(false);
      this.serverError.set(
        err?.error?.message || 'Credenciales incorrectas. Intenta de nuevo.'
      );
    },
  });
}
}