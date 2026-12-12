import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';

import { API } from './api-url';
import { toParams } from './http-params';
import type {
  AuthResponse,
  ChangePasswordRequest,
  Page,
  PageQuery,
  RegisterRequest,
  Role,
  UpdateProfileRequest,
  UserResponse,
} from './models';

@Injectable({ providedIn: 'root' })
export class UserApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${API}/users`;

  me(): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.base}/me`);
  }

  updateMe(body: UpdateProfileRequest): Observable<UserResponse> {
    return this.http.put<UserResponse>(`${this.base}/me`, body);
  }

  /** Ferme les autres sessions et renvoie de nouveaux jetons pour celle-ci. */
  changePassword(body: ChangePasswordRequest): Observable<AuthResponse> {
    return this.http.put<AuthResponse>(`${this.base}/me/password`, body);
  }

  uploadPhoto(file: File): Observable<UserResponse> {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.http.post<UserResponse>(`${this.base}/me/photo`, form);
  }

  deletePhoto(): Observable<UserResponse> {
    return this.http.delete<UserResponse>(`${this.base}/me/photo`);
  }

  // ------------------------------------------------------------ administration

  list(
    filters: { role?: Role | null; keyword?: string | null } = {},
    page: PageQuery = {},
  ): Observable<Page<UserResponse>> {
    return this.http.get<Page<UserResponse>>(this.base, { params: toParams(filters, page) });
  }

  create(body: RegisterRequest): Observable<UserResponse> {
    return this.http.post<UserResponse>(this.base, body);
  }

  changeRole(id: number, role: Role): Observable<UserResponse> {
    return this.http.patch<UserResponse>(`${this.base}/${id}/role`, { role });
  }

  setEnabled(id: number, enabled: boolean): Observable<UserResponse> {
    return this.http.patch<UserResponse>(`${this.base}/${id}/enabled`, { enabled });
  }
}
