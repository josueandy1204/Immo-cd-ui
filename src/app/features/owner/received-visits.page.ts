import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  AlertController,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonLabel,
  IonMenuButton,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import type { VisitRequest, VisitRequestStatus } from '../../core/api/models';
import { VisitApi } from '../../core/api/visit-api.service';
import { Notifier } from '../../core/ui/notifier.service';
import { EmptyStateComponent } from '../shared/empty-state.component';
import { toLocalDateTime } from '../shared/format';
import { DateFrPipe, RelativeDatePipe } from '../shared/pipes';
import { StatusBadgeComponent } from '../shared/status-badge.component';

@Component({
  selector: 'app-received-visits',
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
    StatusBadgeComponent,
    EmptyStateComponent,
    DateFrPipe,
    RelativeDatePipe,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
        <ion-title>Visites reçues</ion-title>
      </ion-toolbar>
      <ion-toolbar>
        <ion-segment [(ngModel)]="filter" (ionChange)="load()">
          <ion-segment-button value="PENDING"><ion-label>À traiter</ion-label></ion-segment-button>
          <ion-segment-button value="ACCEPTED"><ion-label>Acceptées</ion-label></ion-segment-button>
          <ion-segment-button value="ALL"><ion-label>Toutes</ion-label></ion-segment-button>
        </ion-segment>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="page">
        <div class="stack">
          @for (visit of visits(); track visit.id) {
            <article class="list-card" style="grid-template-columns: 1fr auto">
              <div>
                <h3>{{ visit.requester.fullName }}</h3>
                <p>
                  pour <a [routerLink]="['/annonces', visit.property.id]">{{ visit.property.title }}</a>
                  <span class="muted"> · reçue {{ visit.createdAt | relative }}</span>
                </p>
                <p class="row">
                  <app-status-badge kind="visit" [status]="visit.status" />
                  {{ visit.status === 'ACCEPTED' ? 'Prévue le' : 'Souhaitée le' }}
                  <b>{{ visit.confirmedAt ?? visit.preferredAt | dateFr: true }}</b>
                </p>
                @if (visit.message) {
                  <p>
                    <i>« {{ visit.message }} »</i>
                  </p>
                }
                <p class="muted">
                  @if (visit.requester.phone) {
                    <a [href]="'tel:' + visit.requester.phone">{{ visit.requester.phone }}</a> ·
                  }
                  @if (visit.requester.email) {
                    <a [href]="'mailto:' + visit.requester.email">{{ visit.requester.email }}</a>
                  }
                </p>
              </div>
              <div class="list-card__actions">
                @for (action of visit.allowedTransitions; track action) {
                  <ion-button
                    size="small"
                    [fill]="action === 'ACCEPTED' || action === 'COMPLETED' ? 'solid' : 'outline'"
                    [color]="action === 'DECLINED' || action === 'CANCELLED' ? 'danger' : 'primary'"
                    (click)="act(visit, action)"
                  >
                    {{ labels[action] }}
                  </ion-button>
                }
              </div>
            </article>
          }
        </div>
        @if (!loading() && visits().length === 0) {
          <app-empty-state
            icon="calendar-outline"
            title="Aucune demande ici"
            message="Les demandes de visite de vos annonces apparaîtront ici."
          />
        }
      </div>
    </ion-content>
  `,
})
export class ReceivedVisitsPage {
  private readonly api = inject(VisitApi);
  private readonly notifier = inject(Notifier);
  private readonly alerts = inject(AlertController);

  protected filter: VisitRequestStatus | 'ALL' = 'PENDING';
  protected readonly visits = signal<VisitRequest[]>([]);
  protected readonly loading = signal(true);
  protected readonly labels: Record<VisitRequestStatus, string> = {
    ACCEPTED: 'Accepter',
    DECLINED: 'Refuser',
    COMPLETED: 'Visite effectuée',
    CANCELLED: 'Annuler',
    PENDING: 'Remettre en attente',
  };

  ionViewWillEnter(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    const status = this.filter === 'ALL' ? null : this.filter;
    this.api.received({ status }, { size: 100, sort: 'createdAt,desc' }).subscribe({
      next: (page) => {
        this.visits.set(page.content);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected async act(visit: VisitRequest, status: VisitRequestStatus): Promise<void> {
    let message: string | null = null;
    let confirmedAt: string | null = null;
    if (status === 'ACCEPTED') {
      const result = await this.askAcceptance(visit);
      if (!result) {
        return;
      }
      ({ message, confirmedAt } = result);
    } else if (status === 'DECLINED' || status === 'CANCELLED') {
      message = await this.notifier.prompt(
        status === 'DECLINED' ? 'Refuser la visite' : 'Annuler la visite',
        'Message au demandeur (facultatif)',
        'Confirmer',
        false,
      );
      if (message === null) {
        return;
      }
    }
    this.api.changeStatus(visit.id, { status, message: message || null, confirmedAt }).subscribe((updated) => {
      this.visits.update((list) =>
        this.filter === 'ALL'
          ? list.map((v) => (v.id === updated.id ? updated : v))
          : list.filter((v) => v.id !== updated.id),
      );
      void this.notifier.success('Réponse envoyée.');
    });
  }

  /** Acceptation : date retenue (par défaut celle souhaitée) et consignes facultatives. */
  private async askAcceptance(
    visit: VisitRequest,
  ): Promise<{ message: string | null; confirmedAt: string | null } | null> {
    const alert = await this.alerts.create({
      header: 'Accepter la visite',
      message: 'Laissez la date proposée ou choisissez-en une autre. Votre numéro sera communiqué au demandeur.',
      inputs: [
        { name: 'date', type: 'datetime-local', value: visit.preferredAt.slice(0, 16) },
        { name: 'message', type: 'textarea', placeholder: "Consignes d'accès (facultatif)" },
      ],
      buttons: [
        { text: 'Annuler', role: 'cancel' },
        { text: 'Accepter', role: 'confirm' },
      ],
    });
    await alert.present();
    const { role, data } = await alert.onDidDismiss<{ values: { date?: string; message?: string } }>();
    if (role !== 'confirm') {
      return null;
    }
    const date = data?.values.date;
    const changed = date && date !== visit.preferredAt.slice(0, 16);
    return {
      message: data?.values.message?.trim() || null,
      confirmedAt: changed ? toLocalDateTime(new Date(date)) : null,
    };
  }
}
