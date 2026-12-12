import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';

import { API } from './api-url';
import { toParams } from './http-params';
import type { Page, PageQuery, Property, SavedSearch, SearchCriteria } from './models';

/** Espace locataire / acheteur : favoris et recherches enregistrées. */
@Injectable({ providedIn: 'root' })
export class SeekerApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${API}/me`;

  favorites(page: PageQuery = {}): Observable<Page<Property>> {
    return this.http.get<Page<Property>>(`${this.base}/favorites`, { params: toParams(page) });
  }

  favoriteIds(): Observable<number[]> {
    return this.http.get<number[]>(`${this.base}/favorites/ids`);
  }

  addFavorite(propertyId: number): Observable<void> {
    return this.http.put<void>(`${this.base}/favorites/${propertyId}`, null);
  }

  removeFavorite(propertyId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/favorites/${propertyId}`);
  }

  savedSearches(): Observable<SavedSearch[]> {
    return this.http.get<SavedSearch[]>(`${this.base}/saved-searches`);
  }

  saveSearch(name: string, criteria: SearchCriteria): Observable<SavedSearch> {
    return this.http.post<SavedSearch>(`${this.base}/saved-searches`, { name, criteria });
  }

  deleteSavedSearch(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/saved-searches/${id}`);
  }

  savedSearchResults(id: number, page: PageQuery = {}): Observable<Page<Property>> {
    return this.http.get<Page<Property>>(`${this.base}/saved-searches/${id}/results`, { params: toParams(page) });
  }
}
