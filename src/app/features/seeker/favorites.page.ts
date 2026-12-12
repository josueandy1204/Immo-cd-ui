import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButtons, IonContent, IonHeader, IonMenuButton, IonTitle, IonToolbar } from '@ionic/angular';

import type { Property } from '../../core/api/models';
import { SeekerApi } from '../../core/api/seeker-api.service';
import { FavoritesStore } from '../../core/state/favorites.store';
import { EmptyStateComponent } from '../shared/empty-state.component';
import { PropertyCardComponent } from '../shared/property-card.component';

@Component({
  selector: 'app-favorites',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonMenuButton,
    IonTitle,
    IonContent,
    PropertyCardComponent,
    EmptyStateComponent,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
        <ion-title>Mes favoris</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="page">
        <div class="page-head">
          <div>
            <h1>Mes favoris</h1>
            <p>Les biens que vous avez gardés de côté, sur tous vos appareils.</p>
          </div>
        </div>
        @if (loading()) {
          <div class="grid-cards">
            @for (i of [1, 2, 3]; track i) {
              <div class="skeleton-card" aria-hidden="true"></div>
            }
          </div>
        } @else {
          <div class="grid-cards">
            @for (property of visible(); track property.id) {
              <app-property-card [property]="property" [showStatus]="property.status !== 'PUBLISHED'" />
            }
          </div>
          @if (visible().length === 0) {
            <app-empty-state
              icon="heart-outline"
              title="Aucun favori pour l'instant"
              message="Touchez le cœur d'une annonce pour la retrouver ici."
            >
              <a class="btn btn--primary" routerLink="/annonces">Parcourir les annonces</a>
            </app-empty-state>
          }
        }
      </div>
    </ion-content>
  `,
})
export class FavoritesPage {
  private readonly api = inject(SeekerApi);
  private readonly store = inject(FavoritesStore);

  private readonly items = signal<Property[]>([]);
  protected readonly loading = signal(true);
  /** Un favori retiré depuis cette page disparaît immédiatement. */
  protected readonly visible = (): Property[] => this.items().filter((p) => this.store.has(p.id));

  ionViewWillEnter(): void {
    this.api.favorites({ size: 100 }).subscribe({
      next: (page) => {
        this.items.set(page.content);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
