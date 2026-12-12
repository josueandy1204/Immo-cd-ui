import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonTextarea,
  IonTitle,
  IonToolbar,
  ModalController,
} from '@ionic/angular';

import type { Property } from '../../core/api/models';
import { VisitApi } from '../../core/api/visit-api.service';
import { toApiError } from '../../core/http/api-error';
import { Notifier } from '../../core/ui/notifier.service';
import { toLocalDateTime } from '../../features/shared/format';

/** Feuille modale « Demander une visite » : date souhaitée et message au propriétaire. */
@Component({
  selector: 'app-visit-request-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonContent,
    IonInput,
    IonTextarea,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>Demander une visite</ion-title>
        <ion-buttons slot="end"><ion-button (click)="close()">Fermer</ion-button></ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <p class="muted">{{ property().title }}</p>
      <form class="form" [formGroup]="form" (ngSubmit)="submit()">
        <ion-input
          formControlName="preferredAt"
          type="datetime-local"
          [min]="minDate"
          label="Date et heure souhaitées"
          labelPlacement="stacked"
          fill="outline"
          errorText="Choisissez une date dans le futur."
        />
        <ion-textarea
          formControlName="message"
          label="Message au propriétaire (facultatif)"
          labelPlacement="stacked"
          fill="outline"
          [autoGrow]="true"
          [counter]="true"
          maxlength="1000"
          placeholder="Présentez-vous, précisez la durée du bail ou vos questions."
        />
        @if (error()) {
          <div class="notice danger" role="alert">{{ error() }}</div>
        }
        <ion-button type="submit" expand="block" [disabled]="sending()">Envoyer la demande</ion-button>
        <p class="muted" style="font-size: 0.88rem">
          Le propriétaire vous répond dans « Mes visites ». Son numéro vous est communiqué dès qu'il accepte.
        </p>
      </form>
    </ion-content>
  `,
})
export class VisitRequestModalComponent {
  readonly property = input.required<Property>();

  private readonly api = inject(VisitApi);
  private readonly modals = inject(ModalController);
  private readonly notifier = inject(Notifier);

  protected readonly minDate = toLocalDateTime(new Date(Date.now() + 60 * 60 * 1000)).slice(0, 16);
  protected readonly sending = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly form = new FormGroup({
    preferredAt: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    message: new FormControl('', { nonNullable: true }),
  });

  protected submit(): void {
    const { preferredAt, message } = this.form.getRawValue();
    if (!preferredAt || new Date(preferredAt) <= new Date()) {
      this.form.controls.preferredAt.setErrors({ future: true });
      this.form.controls.preferredAt.markAsTouched();
      return;
    }
    this.sending.set(true);
    this.error.set(null);
    this.api
      .request(this.property().id, {
        preferredAt: toLocalDateTime(new Date(preferredAt)),
        message: message.trim() || null,
      })
      .subscribe({
        next: () => {
          void this.notifier.success('Demande envoyée au propriétaire.');
          void this.modals.dismiss(true, 'sent');
        },
        error: (e: unknown) => {
          this.sending.set(false);
          this.error.set(toApiError(e).message);
        },
      });
  }

  protected close(): void {
    void this.modals.dismiss(null, 'cancel');
  }
}
