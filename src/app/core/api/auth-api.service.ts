import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { type Observable } from 'rxjs';

import { API } from './api-url';
import type { AuthResponse, LoginRequest, RegisterRequest } from './models';

@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly http = inject(HttpClient);

  login(body: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${API}/auth/login`, body);
  }
  // loginWithGoogle(idToken: string): Observable<AuthResponse> {
  // return this.http.post<AuthResponse>(`${API}/google`, { idToken }).pipe(tap((r) => this.setSession(r)));
  // }
  register(body: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${API}/auth/register`, body);
  }

  refresh(refreshToken: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${API}/auth/refresh`, { refreshToken });
  }

  logout(refreshToken: string): Observable<void> {
    return this.http.post<void>(`${API}/auth/logout`, { refreshToken });
  }
}
