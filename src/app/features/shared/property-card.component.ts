import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonIcon } from '@ionic/angular';

import { fileUrl } from '../../core/api/api-url';
import { PROPERTY_TYPES, TRANSACTIONS } from '../../core/api/labels';
import { AuthStore } from '../../core/auth/auth.store';
import { FavoritesStore } from '../../core/state/favorites.store';

import { PricePipe } from './pipes';
import { StatusBadgeComponent } from './status-badge.component'; 
import type { Property } from '../../core/models/model'; 


/** Carte d'annonce des listes : vignette, prix, localisation, caractéristiques, favori. */
@Component({
  selector: 'app-property-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IonIcon, PricePipe, StatusBadgeComponent],
  template: `
    @let p = property();
    <article class="property-card">
      <a class="property-card__media" [routerLink]="link()" [attr.aria-label]="p.title">
        @if (cover(); as src) {
          <img [src]="src" [alt]="'Photo : ' + p.title" loading="lazy" decoding="async" />
        } @else {
          <div class="property-card__placeholder"><ion-icon name="home-outline" aria-hidden="true"></ion-icon></div>
        }
        <span class="property-card__tag" [class.rent]="p.transactionType === 'RENT'">{{ transaction() }}</span>
      </a>
      @if (favorites.enabled()) {
        <button
          type="button"
          class="property-card__fav"
          [class.active]="isFavorite()"
          [attr.aria-pressed]="isFavorite()"
          [attr.aria-label]="isFavorite() ? 'Retirer des favoris' : 'Ajouter aux favoris'"
          (click)="favorites.store.toggle(p.id)"
        >
          <ion-icon [name]="isFavorite() ? 'heart' : 'heart-outline'" aria-hidden="true"></ion-icon>
        </button>
      }
      <a class="property-card__body" [routerLink]="link()">
        <div class="property-card__price">{{ p.price | price: p.currency : p.transactionType }}</div>
        <h3 class="property-card__title">{{ p.title }}</h3>
        <div class="property-card__place">
          <ion-icon name="location-outline" aria-hidden="true"></ion-icon>
          {{ p.address.neighborhood }}, {{ p.address.city }}
        </div>
        <div class="property-card__facts">
          <span>{{ type() }}</span>
          @if (p.bedrooms) {
            <span>{{ p.bedrooms }} ch.</span>
          }
          @if (p.surfaceArea) {
            <span>{{ p.surfaceArea }} m²</span>
          }
        </div>
        @if (showStatus()) {
          <app-status-badge [status]="p.status" />
        }
      </a>
    </article>
  `,
})
export class PropertyCardComponent {
  readonly property = input.required<Property>();
  readonly showStatus = input(false);
  /** Lien de destination (par défaut, la fiche publique). */
  readonly linkTo = input<unknown[] | null>(null);

  private readonly auth = inject(AuthStore);
  protected readonly favorites = {
    store: inject(FavoritesStore),
    enabled: computed(() => this.auth.isSeeker()),
  };

  protected readonly link = computed(() => this.linkTo() ?? ['/annonces', this.property().id]);
  protected readonly cover = computed(() => fileUrl(this.property().coverThumbnailUrl));
  protected readonly transaction = computed(() => TRANSACTIONS[this.property().transactionType]);
  protected readonly type = computed(
    () => PROPERTY_TYPES[this.property().propertyType] ?? this.property().propertyType,
  );
  protected readonly isFavorite = computed(() => this.favorites.store.has(this.property().id));
}
