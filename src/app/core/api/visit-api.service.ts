import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';

import { API } from './api-url';
import { toParams } from './http-params';
import type {
  Page,
  PageQuery,
  VisitRequest,
  VisitRequestCreate,
  VisitRequestStatus,
  VisitStatusChange,
} from './models';

@Injectable({ providedIn: 'root' })
export class VisitApi {
  private readonly http = inject(HttpClient);

  request(propertyId: number, body: VisitRequestCreate): Observable<VisitRequest> {
    return this.http.post<VisitRequest>(`${API}/properties/${propertyId}/visit-requests`, body);
  }

  /** Demandes que j'ai faites (locataire / acheteur). */
  mine(status?: VisitRequestStatus | null, page: PageQuery = {}): Observable<Page<VisitRequest>> {
    return this.http.get<Page<VisitRequest>>(`${API}/me/visit-requests`, { params: toParams({ status }, page) });
  }

  /** Demandes reçues sur mes annonces (un administrateur les voit toutes). */
  received(
    filters: { status?: VisitRequestStatus | null; propertyId?: number | null } = {},
    page: PageQuery = {},
  ): Observable<Page<VisitRequest>> {
    return this.http.get<Page<VisitRequest>>(`${API}/me/received-visit-requests`, {
      params: toParams(filters, page),
    });
  }

  changeStatus(id: number, body: VisitStatusChange): Observable<VisitRequest> {
    return this.http.patch<VisitRequest>(`${API}/visit-requests/${id}/status`, body);
  }
}
