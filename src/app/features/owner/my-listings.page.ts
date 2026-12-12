import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonLabel,
  IonMenuButton,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import type { Property, PropertyStatus } from '../../core/api/models';
import { PropertyApi } from '../../core/api/property-api.service';
import { EmptyStateComponent } from '../shared/empty-state.component';
import { PricePipe, FileUrlPipe, RelativeDatePipe } from '../shared/pipes';
import { StatusBadgeComponent } from '../shared/status-badge.component';

type Filter = 'ALL' | PropertyStatus | 'CLOSED';

@Component({
  selector: 'app-my-listings',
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
    IonButton,
    IonIcon,
    StatusBadgeComponent,
    EmptyStateComponent,
    PricePipe,
    FileUrlPipe,
    RelativeDatePipe,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
        <ion-title>Mes annonces</ion-title>
      </ion-toolbar>
      <ion-toolbar>
        <ion-segment [scrollable]="true" [(ngModel)]="filter" (ionChange)="changeFilter()">
          <ion-segment-button value="ALL"><ion-label>Toutes</ion-label></ion-segment-button>
          <ion-segment-button value="PUBLISHED"><ion-label>En ligne</ion-label></ion-segment-button>
          <ion-segment-button value="PENDING"><ion-label>En attente</ion-label></ion-segment-button>
          <ion-segment-button value="RESERVED"><ion-label>Réservées</ion-label></ion-segment-button>
          <ion-segment-button value="REJECTED"><ion-label>Rejetées</ion-label></ion-segment-button>
          <ion-segment-button value="CLOSED"><ion-label>Clôturées</ion-label></ion-segment-button>
        </ion-segment>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="page">
        <div class="page-head">
          <div>
            <h1>Mes annonces</h1>
            <p>{{ listings().length }} annonce{{ listings().length > 1 ? 's' : '' }}</p>
          </div>
          <a class="btn btn--primary" routerLink="/proprietaire/nouvelle">
            <ion-icon name="add-outline" aria-hidden="true" /> Nouvelle annonce
          </a>
        </div>
        <div class="stack">
          @for (p of listings(); track p.id) {
            <article class="list-card">
              @if (p.coverThumbnailUrl | fileUrl; as src) {
                <img class="list-card__thumb" [src]="src" alt="" />
              } @else {
                <div class="list-card__thumb"><ion-icon name="images-outline" aria-hidden="true" /></div>
              }
              <div>
                <h3>
                  <a [routerLink]="['/proprietaire/annonces', p.id]">{{ p.title }}</a>
                </h3>
                <p class="muted">
                  {{ p.address.neighborhood }}, {{ p.address.city }} ·
                  {{ p.price | price: p.currency : p.transactionType }}
                </p>
                <p class="row">
                  <app-status-badge [status]="p.status" />
                  <span class="muted" style="font-size: 0.85rem">
                    {{ p.photoDetails.length }} photo{{ p.photoDetails.length > 1 ? 's' : '' }} · modifiée
                    {{ p.updatedAt | relative }}
                  </span>
                </p>
                @if (p.rejectionReason) {
                  <p class="notice danger" style="margin: 6px 0 0">Motif du rejet : {{ p.rejectionReason }}</p>
                }
              </div>
              <div class="list-card__actions">
                <ion-button size="small" fill="outline" [routerLink]="['/annonces', p.id]">Voir</ion-button>
                <ion-button size="small" [routerLink]="['/proprietaire/annonces', p.id]">Gérer</ion-button>
              </div>
            </article>
          }
        </div>
        @if (!loading() && listings().length === 0) {
          <app-empty-state
            icon="home-outline"
            title="Aucune annonce ici"
            message="Publiez votre premier bien en quelques minutes."
          >
            <a class="btn btn--primary" routerLink="/proprietaire/nouvelle">Publier une annonce</a>
          </app-empty-state>
        }
      </div>
    </ion-content>
  `,
})
export class MyListingsPage {
  /** Filtre transmis par le tableau de bord (?statut=…). */
  readonly statut = input<string>();

  private readonly api = inject(PropertyApi);
  private readonly router = inject(Router);

  protected filter: Filter = 'ALL';
  protected readonly listings = signal<Property[]>([]);
  protected readonly loading = signal(true);

  ionViewWillEnter(): void {
    this.filter = (this.statut() as Filter | undefined) ?? this.filter;
    this.load();
  }

  protected changeFilter(): void {
    void this.router.navigate([], {
      queryParams: { statut: this.filter === 'ALL' ? null : this.filter },
      replaceUrl: true,
    });
    this.load();
  }

  private load(): void {
    const status = this.filter === 'ALL' || this.filter === 'CLOSED' ? null : this.filter;
    this.loading.set(true);
    this.api.mine(status, { size: 100, sort: 'updatedAt,desc' }).subscribe({
      next: (page) => {
        const list =
          this.filter === 'CLOSED'
            ? page.content.filter((p) => p.status === 'SOLD' || p.status === 'RENTED')
            : page.content;
        this.listings.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
