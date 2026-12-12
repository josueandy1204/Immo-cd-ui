import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonMenuButton,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import type { Property, TransactionType } from '../../core/api/models';
import { PropertyApi } from '../../core/api/property-api.service';
import { AuthStore } from '../../core/auth/auth.store';
import { homeFor } from '../../core/auth/guards';
import { PropertyCardComponent } from '../../features/shared/property-card.component';

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonMenuButton,
    IonTitle,
    IonContent,
    IonSegment,
    IonSegmentButton,
    IonLabel,
    IonInput,
    IonButton,
    IonIcon,
    PropertyCardComponent,
  ],
  template: `
    <ion-header class="ion-hide-lg-up">
      <ion-toolbar>
        <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
        <ion-title>Immo CD</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="page">
        <section class="hero">
          <h1>Trouvez votre prochain logement en RDC</h1>
          <p>Maisons, appartements, terrains et bureaux, vérifiés avant publication.</p>
          <form class="hero-search" (ngSubmit)="search()" role="search">
            <ion-segment [(ngModel)]="transaction" name="transaction" aria-label="Type de recherche">
              <ion-segment-button value="RENT"><ion-label>Louer</ion-label></ion-segment-button>
              <ion-segment-button value="SALE"><ion-label>Acheter</ion-label></ion-segment-button>
            </ion-segment>
            <ion-input
              [(ngModel)]="place"
              name="place"
              aria-label="Ville ou quartier"
              placeholder="Ville ou quartier, ex. Bukavu"
              autocomplete="address-level2"
            />
            <ion-button type="submit" size="default">
              <ion-icon slot="start" name="search-outline" aria-hidden="true" />
              Rechercher
            </ion-button>
          </form>
          <nav class="chips" aria-label="Villes populaires">
            @for (city of cities; track city) {
              <a [routerLink]="['/annonces']" [queryParams]="{ city }">{{ city }}</a>
            }
          </nav>
        </section>

        <div class="page-head">
          <div>
            <h2 class="section-title">Dernières annonces</h2>
          </div>
          <a class="btn btn--ghost" routerLink="/annonces">Voir toutes les annonces</a>
        </div>

        <div class="grid-cards" aria-live="polite">
          @if (loading()) {
            @for (i of [1, 2, 3, 4]; track i) {
              <div class="skeleton-card" aria-hidden="true"></div>
            }
          } @else {
            @for (property of latest(); track property.id) {
              <app-property-card [property]="property" />
            } @empty {
              <p class="muted">Aucune annonce publiée pour le moment.</p>
            }
          }
        </div>

        <section class="grid-2" style="margin-top: 32px">
          <div class="panel">
            <h2>Vous cherchez un logement ?</h2>
            <p class="muted">
              Enregistrez vos favoris, demandez une visite en deux clics et recevez les nouvelles annonces qui
              correspondent à votre recherche.
            </p>
            <a class="btn btn--primary" [routerLink]="auth.isAuthenticated() ? next() : '/inscription'">
              {{ auth.isAuthenticated() ? 'Mon espace' : 'Créer un compte gratuit' }}
            </a>
          </div>
          <div class="panel">
            <h2>Vous êtes propriétaire ou agence ?</h2>
            <p class="muted">
              Publiez vos biens avec jusqu'à 10 photos, suivez les demandes de visite et marquez vos biens réservés,
              vendus ou loués.
            </p>
            <a class="btn btn--ghost" [routerLink]="auth.isPublisher() ? '/proprietaire/nouvelle' : '/inscription'">
              Publier une annonce
            </a>
          </div>
        </section>
      </div>
    </ion-content>
  `,
})
export class HomePage {
  private readonly api = inject(PropertyApi);
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthStore);

  protected readonly cities = ['Kinshasa', 'Lubumbashi', 'Bukavu', 'Goma', 'Kisangani'];
  protected transaction: TransactionType = 'RENT';
  protected place = '';
  protected readonly latest = signal<Property[]>([]);
  protected readonly loading = signal(true);

  protected next = (): string => homeFor(this.auth.role());

  ionViewWillEnter(): void {
    this.api.search({}, { size: 8, sort: 'createdAt,desc' }).subscribe({
      next: (page) => {
        this.latest.set(page.content);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  /** Une grande ville connue devient un filtre « ville » ; sinon le texte est cherché dans les annonces. */
  protected search(): void {
    const place = this.place.trim();
    const city = this.cities.find((c) => c.toLowerCase() === place.toLowerCase());
    void this.router.navigate(['/annonces'], {
      queryParams: {
        transactionType: this.transaction,
        city: city ?? null,
        keyword: !city && place ? place : null,
      },
    });
  }
}
