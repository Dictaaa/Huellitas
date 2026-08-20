// src/app/core/services/user.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient }         from '@angular/common/http';
import { tap }                from 'rxjs';
import { AuthService }        from './auth.service';
import { API }                from './api.endpoints';

export interface UpdateProfilePayload {
  first_name: string;
  last_name:  string;
  phone?:     string;
  city?:      string;
}

@Injectable({ providedIn: 'root' })
export class UserService {

  private http = inject(HttpClient);
  private auth = inject(AuthService);

  getProfile() {
    return this.http.get<{ user: any }>(API.USER.PROFILE);
  }

  updateProfile(payload: UpdateProfilePayload) {
    return this.http.patch<{ user: any; message: string }>(API.USER.PROFILE, payload).pipe(
      tap(res => {
        // Actualiza el signal con los nuevos datos
        const current = this.auth.currentUser();
        if (current) {
          this.auth.currentUser.set({ ...current, ...res.user });
          localStorage.setItem('huellita_user', JSON.stringify({ ...current, ...res.user }));
        }
      })
    );
  }

  changePassword(current_password: string, new_password: string) {
    return this.auth.changePassword(current_password, new_password);
  }

  deleteAccount() {
    return this.http.delete<{ message: string }>(API.USER.PROFILE);
  }
}