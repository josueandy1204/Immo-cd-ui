import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import type { Property, PropertyStatus } from '../../core/api/models';
import { PropertyApi } from '../../core/api/property-api.service';
import { STATUS_ACTION_LABELS, ownerStatusActions } from '../../core/api/status-rules';
import { AuthStore } from '../../core/auth/auth.store';
import { Notifier } from '../../core/ui/notifier.service';
import { PricePipe, RelativeDatePipe } from '../shared/pipes';
import { StatusBadgeComponent } from '../shared/status-badge.component';

import { PhotoManagerComponent } from './photo-manager.component';

@Component({
  selector: 'app-manage-listing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonButton,
    IonIcon,
    IonSpinner,
    StatusBadgeComponent,
    PhotoManagerComponent,
    PricePipe,
    RelativeDatePipe,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"
          ><ion-back-button defaultHref="/proprietaire/annonces" text="Mes annonces"
        /></ion-buttons>
        <ion-title>Gérer l'annonce</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="page">
        @if (property(); as p) {
          <div class="page-head">
            <div>
              <h1>{{ p.title }}</h1>
              <p class="row">
                <app-status-badge [status]="p.status" />
                {{ p.price | price: p.currency : p.transactionType }} · {{ p.address.neighborhood }},
                {{ p.address.city }} · modifiée {{ p.updatedAt | relative }}
              </p>
            </div>
            <div class="row">
              <ion-button fill="outline" [routerLink]="['/annonces', p.id]">
                <ion-icon slot="start" name="eye-outline" aria-hidden="true" /> Aperçu
              </ion-button>
              @if (editable()) {
                <ion-button [routerLink]="['/proprietaire/annonces', p.id, 'modifier']">
                  <ion-icon slot="start" name="create-outline" aria-hidden="true" /> Modifier
                </ion-button>
              }
            </div>
          </div>

          @if (p.status === 'PENDING') {
            <div class="notice">
              En attente de validation par un administrateur (généralement sous 24 h). Ajoutez des photos pour accélérer
              la validation.
            </div>
          }
          @if (p.rejectionReason) {
            <div class="notice danger">
              Motif du rejet : {{ p.rejectionReason }}. Modifiez l'annonce puis soumettez-la à nouveau.
            </div>
          }

          <div class="detail-layout" style="margin-top: 0">
            <section class="panel">
              <h2>Photos ({{ p.photoDetails.length }}/10)</h2>
              @if (editable()) {
                <app-photo-manager [property]="p" (changed)="property.set($event)" />
              } @else {
                <p class="muted">Une annonce vendue ou louée ne peut plus être modifiée.</p>
              }
            </section>

            <aside class="stack">
              <div class="panel">
                <h2>Statut</h2>
                <div class="stack">
                  @for (action of actions(); track action) {
                    <ion-button
                      [fill]="action === 'REJECTED' ? 'outline' : 'solid'"
                      [color]="action === 'REJECTED' ? 'danger' : 'primary'"
                      expand="block"
                      (click)="changeStatus(p, action)"
                    >
                      {{ actionLabel(action) }}
                    </ion-button>
                  } @empty {
                    <p class="muted" style="margin: 0">Aucune action disponible pour ce statut.</p>
                  }
                </div>
              </div>
              <div class="panel">
                <h2>Zone sensible</h2>
                <ion-button color="danger" fill="clear" (click)="remove(p)">
                  <ion-icon slot="start" name="trash-outline" aria-hidden="true" /> Supprimer l'annonce
                </ion-button>
              </div>
            </aside>
          </div>
        } @else {
          <div class="ion-text-center ion-padding"><ion-spinner aria-label="Chargement" /></div>
        }
      </div>
    </ion-content>
  `,
})
export class ManageListingPage {
  readonly id = input.required<string>();

  private readonly api = inject(PropertyApi);
  private readonly router = inject(Router);
  private readonly notifier = inject(Notifier);
  private readonly auth = inject(AuthStore);

  protected readonly property = signal<Property | null>(null);
  protected readonly editable = computed(() => {
    const status = this.property()?.status;
    return status !== 'SOLD' && status !== 'RENTED';
  });
  protected readonly actions = computed(() => {
    const p = this.property();
    return p ? ownerStatusActions(p, this.auth.role()) : [];
  });

  ionViewWillEnter(): void {
    this.api.get(Number(this.id())).subscribe((p) => this.property.set(p));
  }

  protected actionLabel(status: PropertyStatus): string {
    return STATUS_ACTION_LABELS[status] ?? status;
  }

  protected async changeStatus(p: Property, status: PropertyStatus): Promise<void> {
    let reason: string | null = null;
    if (status === 'REJECTED') {
      reason = await this.notifier.prompt('Motif du rejet', 'ex. Photos insuffisantes', 'Rejeter');
      if (reason === null) {
        return;
      }
    } else if (status === 'SOLD' || status === 'RENTED') {
      const ok = await this.notifier.confirm(
        this.actionLabel(status) + ' ?',
        "L'annonce sera retirée des recherches et les visites en cours seront annulées. Ce choix est définitif.",
        'Confirmer',
      );
      if (!ok) {
        return;
      }
    }
    this.api.changeStatus(p.id, { status, reason }).subscribe((updated) => {
      this.property.set(updated);
      void this.notifier.success('Statut mis à jour.');
    });
  }

  protected async remove(p: Property): Promise<void> {
    const ok = await this.notifier.confirm(
      "Supprimer l'annonce ?",
      "L'annonce et ses photos seront définitivement supprimées.",
      'Supprimer',
      true,
    );
    if (!ok) {
      return;
    }
    this.api.delete(p.id).subscribe(() => {
      void this.notifier.success('Annonce supprimée.');
      void this.router.navigateByUrl('/proprietaire/annonces', { replaceUrl: true });
    });
  }
}
