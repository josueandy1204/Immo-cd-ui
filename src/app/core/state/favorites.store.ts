import { Injectable, computed, effect, inject, signal } from '@angular/core';

import { SeekerApi } from '../api/seeker-api.service';
import { AuthStore } from '../auth/auth.store';
import { Notifier } from '../ui/notifier.service';

/** Favoris du locataire / acheteur connecté, partagés par tous les écrans (cœurs sur les cartes). */
@Injectable({ providedIn: 'root' })
export class FavoritesStore {
  private readonly api = inject(SeekerApi);
  private readonly auth = inject(AuthStore);
  private readonly notifier = inject(Notifier);
  private readonly ids = signal<ReadonlySet<number>>(new Set());

  readonly count = computed(() => this.ids().size);

  constructor() {
    // Recharge à chaque changement d'utilisateur ; vide à la déconnexion.
    effect(() => {
      if (this.auth.isSeeker()) {
        this.api.favoriteIds().subscribe((ids) => this.ids.set(new Set(ids)));
      } else {
        this.ids.set(new Set());
      }
    });
  }

  has(propertyId: number): boolean {
    return this.ids().has(propertyId);
  }

  /** Bascule optimiste : l'icône change tout de suite, et revient en arrière si l'API refuse. */
  toggle(propertyId: number): void {
    const wasFavorite = this.has(propertyId);
    this.update(propertyId, !wasFavorite);
    const call = wasFavorite ? this.api.removeFavorite(propertyId) : this.api.addFavorite(propertyId);
    call.subscribe({
      next: () => void (wasFavorite ? undefined : this.notifier.success('Ajouté à vos favoris')),
      error: () => this.update(propertyId, wasFavorite),
    });
  }

  private update(propertyId: number, favorite: boolean): void {
    const next = new Set(this.ids());
    if (favorite) {
      next.add(propertyId);
    } else {
      next.delete(propertyId);
    }
    this.ids.set(next);
  }
}
