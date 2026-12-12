import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { API } from '../api/api-url';
import type { AuthResponse } from '../api/models';
import { AuthStore } from '../auth/auth.store';

import { authInterceptor } from './auth.interceptor';

const session = (access: string, refresh: string): AuthResponse => ({
  accessToken: access,
  refreshToken: refresh,
  tokenType: 'Bearer',
  expiresIn: 900,
  refreshExpiresIn: 2592000,
  user: {
    id: 1,
    firstName: 'Ruth',
    lastName: 'Kasongo',
    email: 'ruth@exemple.cd',
    phone: null,
    role: 'TENANT',
    profilePhotoUrl: null,
    enabled: true,
    createdAt: '2026-12-01T10:00:00',
  },
});

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let auth: AuthStore;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthStore);
    await auth.apply(session('ancien-jeton', 'refresh-1'));
  });

  afterEach(() => backend.verify());

  it("ajoute le jeton d'accès aux appels de l'API", () => {
    http.get(`${API}/users/me`).subscribe();
    const req = backend.expectOne(`${API}/users/me`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer ancien-jeton');
    req.flush({});
  });

  it('renouvelle la session une seule fois puis rejoue les requêtes expirées', async () => {
    const results: unknown[] = [];
    http.get(`${API}/me/favorites/ids`).subscribe((r) => results.push(r));
    http.get(`${API}/me/saved-searches`).subscribe((r) => results.push(r));

    const expired = { status: 401, statusText: 'Unauthorized' };
    backend.expectOne(`${API}/me/favorites/ids`).flush({ code: 'TOKEN_EXPIRED', message: 'expiré' }, expired);
    backend.expectOne(`${API}/me/saved-searches`).flush({ code: 'TOKEN_EXPIRED', message: 'expiré' }, expired);

    // Un seul appel de renouvellement pour les deux requêtes.
    const refresh = backend.expectOne(`${API}/auth/refresh`);
    expect(refresh.request.body).toEqual({ refreshToken: 'refresh-1' });
    refresh.flush(session('nouveau-jeton', 'refresh-2'));
    await Promise.resolve();

    const retries = backend.match((r) => r.headers.get('Authorization') === 'Bearer nouveau-jeton');
    expect(retries.length).toBe(2);
    retries.forEach((r) => r.flush([]));
    expect(results.length).toBe(2);
  });

  it("n'ajoute pas de jeton aux appels d'authentification", () => {
    http.post(`${API}/auth/login`, {}).subscribe();
    const req = backend.expectOne(`${API}/auth/login`);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush(session('a', 'b'));
  });
});
