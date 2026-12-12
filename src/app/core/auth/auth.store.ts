import { HttpContext } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, finalize, firstValueFrom, map, shareReplay, tap } from 'rxjs';

import { AuthApi } from '../api/auth-api.service';
import { PUBLISHER_ROLES, SEEKER_ROLES } from '../api/labels';
import type { AuthResponse, LoginRequest, RegisterRequest, Role, UserResponse } from '../api/models';
import { toApiError } from '../http/api-error';
import { SILENT } from '../http/http-context';

import { TokenStorage } from './token-storage';

/** État de session de l'application (signals) : utilisateur courant et jetons. */
@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly api = inject(AuthApi);
  private readonly storage = inject(TokenStorage);
  private readonly router = inject(Router);

  private readonly _user = signal<UserResponse | null>(null);
  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private refreshInFlight: Observable<string> | null = null;

  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => this._user() !== null);
  readonly role = computed<Role | null>(() => this._user()?.role ?? null);
  readonly isSeeker = computed(() => SEEKER_ROLES.includes(this.role() as Role));
  readonly isPublisher = computed(() => PUBLISHER_ROLES.includes(this.role() as Role));
  readonly isAdmin = computed(() => this.role() === 'ADMIN');

  /** Au démarrage : restaure la session à partir du refresh token enregistré. */
  async init(): Promise<void> {
    const saved = await this.storage.load();
    this.accessToken = saved.accessToken;
    this.refreshToken = saved.refreshToken;
    if (!this.refreshToken) {
      return;
    }
    try {
      await firstValueFrom(this.refresh());
    } catch (error) {
      // Hors ligne : on garde les jetons pour réessayer au prochain lancement.
      if (toApiError(error).code !== 'NETWORK_ERROR') {
        await this.clear();
      }
    }
  }

  getAccessToken(): string | null {
    return this.accessToken;
  }

  hasRole(...roles: Role[]): boolean {
    const role = this.role();
    return role !== null && roles.includes(role);
  }

  login(body: LoginRequest): Observable<UserResponse> {
    return this.api.login(body).pipe(
      tap((res) => void this.apply(res)),
      map((res) => res.user),
    );
  }

  register(body: RegisterRequest): Observable<UserResponse> {
    return this.api.register(body).pipe(
      tap((res) => void this.apply(res)),
      map((res) => res.user),
    );
  }

  /**
   * Renouvelle le jeton d'accès. Un seul appel à la fois : les requêtes qui reçoivent un 401 en même temps
   * attendent le même renouvellement (le refresh token est à usage unique côté serveur).
   */
  refresh(): Observable<string> {
    if (!this.refreshToken) {
      return new Observable((sub) => sub.error(new Error('Aucune session')));
    }
    if (!this.refreshInFlight) {
      this.refreshInFlight = this.api.refresh(this.refreshToken).pipe(
        tap((res) => void this.apply(res)),
        map((res) => res.accessToken),
        finalize(() => (this.refreshInFlight = null)),
        shareReplay(1),
      );
    }
    return this.refreshInFlight;
  }

  /** Applique une réponse d'authentification (connexion, inscription, refresh, changement de mot de passe). */
  async apply(res: AuthResponse): Promise<void> {
    this.accessToken = res.accessToken;
    this.refreshToken = res.refreshToken;
    this._user.set(res.user);
    await this.storage.save(res.accessToken, res.refreshToken);
  }

  /** Met à jour le profil affiché (après modification du profil ou de la photo). */
  updateUser(user: UserResponse): void {
    this._user.set(user);
  }

  async logout(): Promise<void> {
    const token = this.refreshToken;
    await this.clear();
    if (token) {
      this.api.logout(token).subscribe({ error: () => undefined });
    }
    await this.router.navigateByUrl('/', { replaceUrl: true });
  }

  /** Session expirée : retour à la connexion avec la page demandée en paramètre. */
  async expire(returnUrl: string): Promise<void> {
    await this.clear();
    await this.router.navigate(['/connexion'], { queryParams: { redirect: returnUrl } });
  }

  async clear(): Promise<void> {
    this.accessToken = null;
    this.refreshToken = null;
    this._user.set(null);
    await this.storage.clear();
  }
}

/** Contexte HTTP silencieux, pour les appels dont l'erreur ne doit pas afficher de toast. */
export const silent = (): HttpContext => new HttpContext().set(SILENT, true);
