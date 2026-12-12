import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  IonBadge,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonMenuButton,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { PROPERTY_TYPES, TRANSACTIONS } from '../../core/api/labels';
import type { SavedSearch, SearchCriteria } from '../../core/api/models';
import { SeekerApi } from '../../core/api/seeker-api.service';
import { Notifier } from '../../core/ui/notifier.service';
import { criteriaToParams } from '../public/search-filters';
import { EmptyStateComponent } from '../shared/empty-state.component';
import { DateFrPipe } from '../shared/pipes';

@Component({
  selector: 'app-saved-searches',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonMenuButton,
    IonTitle,
    IonContent,
    IonButton,
    IonBadge,
    IonIcon,
    EmptyStateComponent,
    DateFrPipe,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
        <ion-title>Mes alertes</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="page">
        <div class="page-head">
          <div>
            <h1>Mes recherches enregistrées</h1>
            <p>Créez une alerte depuis la page de recherche, après avoir choisi vos filtres. 10 au maximum.</p>
          </div>
        </div>
        <div class="stack">
          @for (search of searches(); track search.id) {
            <article class="list-card" style="grid-template-columns: 1fr auto">
              <div>
                <h3>
                  {{ search.name }}
                  @if (search.newCount > 0) {
                    <ion-badge color="primary"
                      >{{ search.newCount }} nouvelle{{ search.newCount > 1 ? 's' : '' }}</ion-badge
                    >
                  }
                </h3>
                <p class="muted">{{ describe(search.criteria) }}</p>
                <p class="muted" style="font-size: 0.82rem">Consultée le {{ search.lastCheckedAt | dateFr: true }}</p>
              </div>
              <div class="list-card__actions">
                <ion-button size="small" (click)="open(search)">Voir les annonces</ion-button>
                <ion-button
                  size="small"
                  fill="clear"
                  color="danger"
                  (click)="remove(search)"
                  aria-label="Supprimer l'alerte"
                >
                  <ion-icon slot="icon-only" name="trash-outline" aria-hidden="true" />
                </ion-button>
              </div>
            </article>
          }
        </div>
        @if (!loading() && searches().length === 0) {
          <app-empty-state
            icon="notifications-outline"
            title="Aucune alerte"
            message="Lancez une recherche, ajustez les filtres puis touchez « Créer une alerte »."
          >
            <a class="btn btn--primary" routerLink="/annonces">Rechercher</a>
          </app-empty-state>
        }
      </div>
    </ion-content>
  `,
})
export class SavedSearchesPage {
  private readonly api = inject(SeekerApi);
  private readonly router = inject(Router);
  private readonly notifier = inject(Notifier);

  protected readonly searches = signal<SavedSearch[]>([]);
  protected readonly loading = signal(true);

  ionViewWillEnter(): void {
    this.api.savedSearches().subscribe({
      next: (list) => {
        this.searches.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected describe(c: SearchCriteria): string {
    const parts = [
      c.transactionType ? TRANSACTIONS[c.transactionType] : null,
      c.propertyType ? PROPERTY_TYPES[c.propertyType] : null,
      c.neighborhood,
      c.city,
      c.minBedrooms ? `${c.minBedrooms} ch. et +` : null,
      c.maxPrice ? `jusqu'à ${c.maxPrice} ${c.currency ?? ''}`.trim() : null,
      c.keyword ? `« ${c.keyword} »` : null,
    ];
    return parts.filter(Boolean).join(' · ') || 'Toutes les annonces';
  }

  /** Ouvre la recherche avec ses critères ; le compteur de nouveautés est remis à zéro côté API. */
  protected open(search: SavedSearch): void {
    this.api.savedSearchResults(search.id, { size: 1 }).subscribe(() => {
      this.searches.update((list) => list.map((s) => (s.id === search.id ? { ...s, newCount: 0 } : s)));
    });
    void this.router.navigate(['/annonces'], { queryParams: criteriaToParams(search.criteria) });
  }

  protected async remove(search: SavedSearch): Promise<void> {
    const ok = await this.notifier.confirm('Supprimer cette alerte ?', search.name, 'Supprimer', true);
    if (!ok) {
      return;
    }
    this.api.deleteSavedSearch(search.id).subscribe(() => {
      this.searches.update((list) => list.filter((s) => s.id !== search.id));
    });
  }
}
