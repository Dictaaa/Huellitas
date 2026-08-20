// src/app/core/services/auth.service.ts
import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient }   from '@angular/common/http';
import { Router }       from '@angular/router';
import { tap, catchError, throwError } from 'rxjs';
import { API } from './api.endpoints';

/* ── Interfaces ─────────────────────────────────────────── */
export interface AuthUser {
  id:             number;
  first_name:     string;
  last_name:      string;
  email:          string;
  phone?:         string;
  city?:          string;
  role:           { id: number; name: string };
  status_id:      number;
  active:         boolean;
  email_verified: boolean;
  last_login_at?: string;
}

export interface RegisterPayload {
  first_name: string;
  last_name:  string;
  email:      string;
  phone?:     string;
  city?:      string;
  password:   string;
}

export interface LoginPayload {
  email:    string;
  password: string;
}

export interface AuthResponse {
  token:         string;
  refresh_token: string;
  user:          AuthUser;
  message?:      string;
}

/* ── Claves de localStorage ─────────────────────────────── */
const TOKEN_KEY   = 'huellita_token';
const REFRESH_KEY = 'huellita_refresh';
const USER_KEY    = 'huellita_user';

/* ── Servicio ───────────────────────────────────────────── */
@Injectable({ providedIn: 'root' })
export class AuthService {

  private http   = inject(HttpClient);
  private router = inject(Router);

  /* Signals de estado */
  currentUser  = signal<AuthUser | null>(this.loadUser());
  isLoggedIn   = computed(() => !!this.currentUser());
  isOwner      = computed(() => this.currentUser()?.role?.name === 'owner');
  isAdmin      = computed(() => ['admin','super_admin'].includes(this.currentUser()?.role?.name ?? ''));

  /* ── Register ───────────────────────────────────────── */
  register(payload: RegisterPayload) {
    return this.http.post<AuthResponse>(API.AUTH.REGISTER, payload).pipe(
      tap(res => this.saveSession(res)),
      catchError(err => throwError(() => err))
    );
  }

  /* ── Login ──────────────────────────────────────────── */
  login(payload: LoginPayload) {
    return this.http.post<AuthResponse>(API.AUTH.LOGIN, payload).pipe(
      tap(res => this.saveSession(res)),
      catchError(err => throwError(() => err))
    );
  }

  /* ── Logout ─────────────────────────────────────────── */
  logout() {
    this.http.post(API.AUTH.LOGOUT, {}).subscribe();
    this.clearSession();
    this.router.navigate(['/']);
  }

  /* ── Refresh token ──────────────────────────────────── */
  refreshToken() {
    const refresh_token = localStorage.getItem(REFRESH_KEY);
    if (!refresh_token) return throwError(() => new Error('No refresh token'));

    return this.http.post<{ token: string; refresh_token: string }>(
      API.AUTH.REFRESH, { refresh_token }
    ).pipe(
      tap(res => {
        localStorage.setItem(TOKEN_KEY,   res.token);
        localStorage.setItem(REFRESH_KEY, res.refresh_token);
      }),
      catchError(err => {
        this.clearSession();
        this.router.navigate(['/login']);
        return throwError(() => err);
      })
    );
  }

  /* ── Me ─────────────────────────────────────────────── */
  loadMe() {
    return this.http.get<{ user: AuthUser }>(API.AUTH.ME).pipe(
      tap(res => {
        this.currentUser.set(res.user);
        localStorage.setItem(USER_KEY, JSON.stringify(res.user));
      })
    );
  }

  /* ── Change password ────────────────────────────────── */
  changePassword(current_password: string, new_password: string) {
    return this.http.patch(API.AUTH.CHANGE_PASSWORD, { current_password, new_password });
  }

  /* ── Helpers ────────────────────────────────────────── */
  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  private saveSession(res: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY,   res.token);
    localStorage.setItem(REFRESH_KEY, res.refresh_token);
    localStorage.setItem(USER_KEY,    JSON.stringify(res.user));
    this.currentUser.set(res.user);
  }

  private clearSession(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
    this.currentUser.set(null);
  }

  private loadUser(): AuthUser | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  getHomeRoute(): string {
  const role = this.currentUser()?.role?.name;
  if (role === 'admin' || role === 'super_admin') return '/admin';
  return '/dashboard';
}
}