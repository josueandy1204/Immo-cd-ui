import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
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

import type { VisitRequest } from '../../core/api/models';
import { VisitApi } from '../../core/api/visit-api.service';
import { Notifier } from '../../core/ui/notifier.service';
import { EmptyStateComponent } from '../shared/empty-state.component';
import { DateFrPipe, PricePipe, FileUrlPipe } from '../shared/pipes';
import { StatusBadgeComponent } from '../shared/status-badge.component';


type Filter = 'active' | 'all';

@Component({
  selector: 'app-my-visits',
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
    DateFrPipe,
    PricePipe,
    FileUrlPipe,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
        <ion-title>Mes visites</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="page">
        <div class="page-head">
          <div>
            <h1>Mes demandes de visite</h1>
            <p>Suivez les réponses des propriétaires.</p>
          </div>
          <ion-segment [(ngModel)]="filter" (ionChange)="load()" style="max-width: 320px">
            <ion-segment-button value="active"><ion-label>En cours</ion-label></ion-segment-button>
            <ion-segment-button value="all"><ion-label>Toutes</ion-label></ion-segment-button>
          </ion-segment>
        </div>

        <div class="stack">
          @for (visit of visits(); track visit.id) {
            <article class="list-card">
              @if (visit.property.coverPhotoUrl | fileUrl; as src) {
                <img class="list-card__thumb" [src]="src" alt="" />
              } @else {
                <div class="list-card__thumb"><ion-icon name="home-outline" aria-hidden="true" /></div>
              }
              <div>
                <h3>
                  <a [routerLink]="['/annonces', visit.property.id]">{{ visit.property.title }}</a>
                </h3>
                <p class="muted">
                  {{ visit.property.neighborhood }}, {{ visit.property.city }} ·
                  {{ visit.property.price | price: visit.property.currency : visit.property.transactionType }}
                </p>
                <p>
                  <app-status-badge kind="visit" [status]="visit.status" />
                  @if (visit.status === 'ACCEPTED') {
                    <b> le {{ visit.confirmedAt | dateFr: true }}</b>
                  } @else {
                    <span class="muted"> · souhaitée le {{ visit.preferredAt | dateFr: true }}</span>
                  }
                </p>
                @if (visit.ownerMessage) {
                  <p>
                    <i>« {{ visit.ownerMessage }} »</i>
                  </p>
                }
                @if (visit.owner.phone) {
                  <p>
                    Contact : <b>{{ visit.owner.fullName }}</b> —
                    <a [href]="'tel:' + visit.owner.phone">{{ visit.owner.phone }}</a>
                  </p>
                }
              </div>
              <div class="list-card__actions">
                @if (visit.allowedTransitions.includes('CANCELLED')) {
                  <ion-button fill="outline" color="danger" size="small" (click)="cancel(visit)">Annuler</ion-button>
                }
              </div>
            </article>
          }
        </div>
        @if (!loading() && visits().length === 0) {
          <app-empty-state
            icon="calendar-outline"
            title="Aucune demande de visite"
            message="Depuis la fiche d'un bien, touchez « Demander une visite »."
          >
            <a class="btn btn--primary" routerLink="/annonces">Trouver un bien</a>
          </app-empty-state>
        }
      </div>
    </ion-content>
  `,
})
export class MyVisitsPage {
  private readonly api = inject(VisitApi);
  private readonly notifier = inject(Notifier);

  protected filter: Filter = 'active';
  protected readonly visits = signal<VisitRequest[]>([]);
  protected readonly loading = signal(true);

  ionViewWillEnter(): void {
    this.load();
  }

  protected load(): void {
    this.api.mine(null, { size: 100 }).subscribe({
      next: (page) => {
        const list =
          this.filter === 'active'
            ? page.content.filter((v) => v.status === 'PENDING' || v.status === 'ACCEPTED')
            : page.content;
        this.visits.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected async cancel(visit: VisitRequest): Promise<void> {
    const ok = await this.notifier.confirm(
      'Annuler la visite ?',
      "Le propriétaire sera informé de l'annulation.",
      'Annuler la visite',
      true,
    );
    if (!ok) {
      return;
    }
    this.api.changeStatus(visit.id, { status: 'CANCELLED' }).subscribe((updated) => {
      this.visits.update((list) => list.map((v) => (v.id === updated.id ? updated : v)));
      void this.notifier.success('Visite annulée.');
    });
  }
}
