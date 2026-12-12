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

import type { Property, PropertyStatus } from '../../core/api/models';
import { PropertyApi } from '../../core/api/property-api.service';
import { Notifier } from '../../core/ui/notifier.service';
import { EmptyStateComponent } from '../shared/empty-state.component';
import { PricePipe, FileUrlPipe, RelativeDatePipe } from '../shared/pipes';
import { StatusBadgeComponent } from '../shared/status-badge.component';

import { ModerationActions } from './moderation-actions';

@Component({
  selector: 'app-moderation',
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
        <ion-title>Modération</ion-title>
      </ion-toolbar>
      <ion-toolbar>
        <ion-segment [scrollable]="true" [(ngModel)]="status" (ionChange)="load()">
          <ion-segment-button value="PENDING"><ion-label>À valider</ion-label></ion-segment-button>
          <ion-segment-button value="PUBLISHED"><ion-label>En ligne</ion-label></ion-segment-button>
          <ion-segment-button value="REJECTED"><ion-label>Rejetées</ion-label></ion-segment-button>
          <ion-segment-button value="ALL"><ion-label>Toutes</ion-label></ion-segment-button>
        </ion-segment>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="page">
        <div class="page-head">
          <div>
            <h1>{{ status === 'PENDING' ? 'File de modération' : 'Annonces' }}</h1>
            <p>
              {{ total() }} annonce{{ total() > 1 ? 's' : ''
              }}{{ status === 'PENDING' ? ', les plus anciennes en premier' : '' }}
            </p>
          </div>
        </div>
        <div class="stack">
          @for (p of items(); track p.id) {
            <article class="list-card">
              @if (p.coverThumbnailUrl | fileUrl; as src) {
                <img class="list-card__thumb" [src]="src" alt="" />
              } @else {
                <div class="list-card__thumb"><ion-icon name="images-outline" aria-hidden="true" /></div>
              }
              <div>
                <h3>
                  <a [routerLink]="['/annonces', p.id]">{{ p.title }}</a>
                </h3>
                <p class="muted">
                  {{ p.address.neighborhood }}, {{ p.address.city }} ·
                  {{ p.price | price: p.currency : p.transactionType }} · {{ p.photoDetails.length }} photo(s)
                </p>
                <p class="row">
                  <app-status-badge [status]="p.status" />
                  <span class="muted">{{ p.owner.fullName }} · soumise {{ p.createdAt | relative }}</span>
                </p>
                @if (p.rejectionReason) {
                  <p class="muted">Motif : {{ p.rejectionReason }}</p>
                }
              </div>
              <div class="list-card__actions">
                <ion-button size="small" fill="clear" [routerLink]="['/annonces', p.id]">Aperçu</ion-button>
                @if (p.status === 'PENDING' || p.status === 'PUBLISHED') {
                  <ion-button size="small" fill="outline" color="danger" (click)="reject(p)">Rejeter</ion-button>
                }
                @if (p.status === 'PENDING') {
                  <ion-button size="small" (click)="approve(p)">Valider</ion-button>
                }
              </div>
            </article>
          }
        </div>
        @if (!loading() && items().length === 0) {
          <app-empty-state
            icon="checkmark-circle-outline"
            title="Rien à afficher"
            message="Aucune annonce dans cette catégorie."
          />
        }
      </div>
    </ion-content>
  `,
})
export class ModerationPage {
  private readonly api = inject(PropertyApi);
  private readonly moderation = inject(ModerationActions);
  private readonly notifier = inject(Notifier);

  protected status: PropertyStatus | 'ALL' = 'PENDING';
  protected readonly items = signal<Property[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(true);

  ionViewWillEnter(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    const status = this.status === 'ALL' ? null : this.status;
    const sort = this.status === 'PENDING' ? 'createdAt,asc' : 'createdAt,desc';
    this.api.moderation(status, {}, { size: 50, sort }).subscribe({
      next: (page) => {
        this.items.set(page.content);
        this.total.set(page.totalElements);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected approve(p: Property): void {
    this.moderation.approve(p).subscribe((updated) => this.after(updated, 'Annonce publiée.'));
  }

  protected reject(p: Property): void {
    this.moderation.reject(p).subscribe((updated) => this.after(updated, 'Annonce rejetée.'));
  }

  private after(updated: Property, message: string): void {
    void this.notifier.success(message);
    if (this.status === 'ALL') {
      this.items.update((list) => list.map((p) => (p.id === updated.id ? updated : p)));
    } else {
      this.items.update((list) => list.filter((p) => p.id !== updated.id));
      this.total.update((n) => n - 1);
    }
  }
}
