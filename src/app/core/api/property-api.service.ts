import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';

import { API } from './api-url';
import { toParams } from './http-params';
import type {
  Page,
  PageQuery,
  Property,
  PropertyRequest,
  PropertyStatus,
  SearchCriteria,
  StatusChangeRequest,
} from './models';

@Injectable({ providedIn: 'root' })
export class PropertyApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${API}/properties`;

  /** Recherche publique : annonces publiées uniquement. */
  search(criteria: SearchCriteria = {}, page: PageQuery = {}): Observable<Page<Property>> {
    return this.http.get<Page<Property>>(this.base, { params: toParams(criteria, page) });
  }

  get(id: number): Observable<Property> {
    return this.http.get<Property>(`${this.base}/${id}`);
  }

  /** Mes annonces, tous statuts (propriétaire, agent, agence). */
  mine(status?: PropertyStatus | null, page: PageQuery = {}): Observable<Page<Property>> {
    return this.http.get<Page<Property>>(`${this.base}/me`, { params: toParams({ status }, page) });
  }

  create(body: PropertyRequest): Observable<Property> {
    return this.http.post<Property>(this.base, body);
  }

  update(id: number, body: PropertyRequest): Observable<Property> {
    return this.http.put<Property>(`${this.base}/${id}`, body);
  }

  changeStatus(id: number, body: StatusChangeRequest): Observable<Property> {
    return this.http.patch<Property>(`${this.base}/${id}/status`, body);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  addPhotos(id: number, files: File[]): Observable<Property> {
    const form = new FormData();
    files.forEach((file) => form.append('files', file, file.name));
    return this.http.post<Property>(`${this.base}/${id}/photos`, form);
  }

  deletePhoto(id: number, photoId: number): Observable<Property> {
    return this.http.delete<Property>(`${this.base}/${id}/photos/${photoId}`);
  }

  reorderPhotos(id: number, photoIds: number[]): Observable<Property> {
    return this.http.put<Property>(`${this.base}/${id}/photos/order`, { photoIds });
  }

  /** Vue administrateur : toutes les annonces, filtrables par statut (PENDING = file de modération). */
  moderation(
    status?: PropertyStatus | null,
    criteria: SearchCriteria = {},
    page: PageQuery = {},
  ): Observable<Page<Property>> {
    return this.http.get<Page<Property>>(`${this.base}/moderation`, { params: toParams({ status }, criteria, page) });
  }
}
