import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { PROPERTY_TYPES } from '../../core/api/labels';
import type { CurrencyCode, Property, PropertyRequest, PropertyType, TransactionType } from '../../core/api/models';
import { PropertyApi } from '../../core/api/property-api.service';
import { applyFieldErrors, toApiError } from '../../core/http/api-error';
import { Notifier } from '../../core/ui/notifier.service';

const STEPS = ['Le bien', 'Adresse', 'Prix et caractéristiques'] as const;

/** Champs de chaque étape (pour valider l'étape avant de passer à la suivante). */
const STEP_FIELDS: string[][] = [
  ['title', 'propertyType', 'transactionType', 'description'],
  ['address.province', 'address.city', 'address.neighborhood'],
  ['price', 'currency', 'surfaceArea', 'bedrooms', 'bathrooms'],
];

/** Création (« /proprietaire/nouvelle ») et modification (« /proprietaire/annonces/:id/modifier ») d'une annonce. */
@Component({
  selector: 'app-listing-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonTextarea,
    IonButton,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button defaultHref="/proprietaire/annonces" text="Retour" /></ion-buttons>
        <ion-title>{{ editing() ? "Modifier l'annonce" : 'Publier une annonce' }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="page page--narrow" style="max-width: 720px">
        <div class="steps" aria-hidden="true">
          @for (s of steps; track s; let i = $index) {
            <span [class.done]="i <= step()"></span>
          }
        </div>
        <p class="muted">Étape {{ step() + 1 }} sur {{ steps.length }}</p>
        <h1 style="margin-top: 4px">{{ steps[step()] }}</h1>

        @if (editing() && wasPublished()) {
          <div class="notice info">Vos modifications sont enregistrées immédiatement sur l'annonce en ligne.</div>
        }
        @if (editing() && wasRejected()) {
          <div class="notice">Après correction, l'annonce sera de nouveau soumise à la modération.</div>
        }

        <form class="form panel" [formGroup]="form" (ngSubmit)="next()" novalidate>
          @switch (step()) {
            @case (0) {
              <ion-input
                formControlName="title"
                label="Titre de l'annonce"
                labelPlacement="stacked"
                fill="outline"
                [counter]="true"
                maxlength="150"
                placeholder="ex. Maison 4 chambres avec jardin à Nyalukemba"
                [errorText]="err('title', 'Entre 5 et 150 caractères.')"
              />
              <div class="two">
                <ion-select
                  formControlName="transactionType"
                  label="Transaction"
                  labelPlacement="stacked"
                  fill="outline"
                  interface="popover"
                >
                  <ion-select-option value="RENT">Location</ion-select-option>
                  <ion-select-option value="SALE">Vente</ion-select-option>
                </ion-select>
                <ion-select
                  formControlName="propertyType"
                  label="Type de bien"
                  labelPlacement="stacked"
                  fill="outline"
                  interface="popover"
                >
                  @for (t of types; track t[0]) {
                    <ion-select-option [value]="t[0]">{{ t[1] }}</ion-select-option>
                  }
                </ion-select>
              </div>
              <ion-textarea
                formControlName="description"
                label="Description"
                labelPlacement="stacked"
                fill="outline"
                [autoGrow]="true"
                rows="6"
                [counter]="true"
                maxlength="5000"
                placeholder="Pièces, état, eau et électricité, accès, voisinage…"
                [errorText]="err('description', 'Entre 20 et 5000 caractères.')"
              />
            }
            @case (1) {
              <div formGroupName="address" class="form">
                <div class="two">
                  <ion-input
                    formControlName="province"
                    label="Province"
                    labelPlacement="stacked"
                    fill="outline"
                    placeholder="ex. Sud-Kivu"
                    [errorText]="err('address.province', 'La province est obligatoire.')"
                  />
                  <ion-input
                    formControlName="city"
                    label="Ville"
                    labelPlacement="stacked"
                    fill="outline"
                    placeholder="ex. Bukavu"
                    [errorText]="err('address.city', 'La ville est obligatoire.')"
                  />
                </div>
                <div class="two">
                  <ion-input
                    formControlName="commune"
                    label="Commune (facultatif)"
                    labelPlacement="stacked"
                    fill="outline"
                    placeholder="ex. Ibanda"
                  />
                  <ion-input
                    formControlName="neighborhood"
                    label="Quartier"
                    labelPlacement="stacked"
                    fill="outline"
                    placeholder="ex. Nyalukemba"
                    [errorText]="err('address.neighborhood', 'Le quartier est obligatoire.')"
                  />
                </div>
                <div class="two">
                  <ion-input
                    formControlName="street"
                    label="Avenue ou rue (facultatif)"
                    labelPlacement="stacked"
                    fill="outline"
                  />
                  <ion-input
                    formControlName="streetNumber"
                    label="Numéro (facultatif)"
                    labelPlacement="stacked"
                    fill="outline"
                  />
                </div>
                <ion-input
                  formControlName="landmark"
                  label="Point de repère (facultatif)"
                  labelPlacement="stacked"
                  fill="outline"
                  placeholder="ex. Près de la station Engen"
                />
              </div>
            }
            @case (2) {
              <div class="two">
                <ion-input
                  formControlName="price"
                  type="number"
                  inputmode="decimal"
                  min="0"
                  [label]="form.controls.transactionType.value === 'RENT' ? 'Loyer mensuel' : 'Prix de vente'"
                  labelPlacement="stacked"
                  fill="outline"
                  [errorText]="err('price', 'Indiquez un prix supérieur à 0.')"
                />
                <ion-select
                  formControlName="currency"
                  label="Devise"
                  labelPlacement="stacked"
                  fill="outline"
                  interface="popover"
                >
                  <ion-select-option value="USD">Dollar (USD)</ion-select-option>
                  <ion-select-option value="CDF">Franc congolais (CDF)</ion-select-option>
                </ion-select>
              </div>
              <div class="two">
                <ion-input
                  formControlName="surfaceArea"
                  type="number"
                  inputmode="decimal"
                  min="0"
                  label="Surface en m² (facultatif)"
                  labelPlacement="stacked"
                  fill="outline"
                />
                <ion-input
                  formControlName="bedrooms"
                  type="number"
                  inputmode="numeric"
                  min="0"
                  label="Chambres (facultatif)"
                  labelPlacement="stacked"
                  fill="outline"
                />
              </div>
              <ion-input
                formControlName="bathrooms"
                type="number"
                inputmode="numeric"
                min="0"
                label="Salles de bain (facultatif)"
                labelPlacement="stacked"
                fill="outline"
              />
            }
          }

          @if (error()) {
            <div class="notice danger" role="alert">{{ error() }}</div>
          }

          <div class="row" style="justify-content: space-between">
            <ion-button fill="clear" [disabled]="step() === 0" (click)="previous()">Précédent</ion-button>
            <ion-button type="submit" [disabled]="saving()">
              {{ isLastStep() ? (editing() ? 'Enregistrer' : 'Enregistrer et ajouter les photos') : 'Continuer' }}
            </ion-button>
          </div>
        </form>
      </div>
    </ion-content>
  `,
})
export class ListingFormPage {
  /** Présent en modification (paramètre de route « :id »). */
  readonly id = input<string>();

  private readonly api = inject(PropertyApi);
  private readonly router = inject(Router);
  private readonly notifier = inject(Notifier);

  protected readonly steps = STEPS;
  protected readonly types = Object.entries(PROPERTY_TYPES) as [PropertyType, string][];
  protected readonly step = signal(0);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  private readonly loaded = signal<Property | null>(null);

  protected readonly editing = computed(() => !!this.id());
  protected readonly isLastStep = computed(() => this.step() === STEPS.length - 1);
  protected readonly wasPublished = computed(() => this.loaded()?.status === 'PUBLISHED');
  protected readonly wasRejected = computed(() => this.loaded()?.status === 'REJECTED');

  protected readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(5), Validators.maxLength(150)],
    }),
    transactionType: new FormControl<TransactionType>('RENT', { nonNullable: true }),
    propertyType: new FormControl<PropertyType>('MAISON', { nonNullable: true }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(20), Validators.maxLength(5000)],
    }),
    address: new FormGroup({
      province: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(80)] }),
      city: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(80)] }),
      commune: new FormControl('', { nonNullable: true }),
      neighborhood: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.maxLength(100)],
      }),
      street: new FormControl('', { nonNullable: true }),
      streetNumber: new FormControl('', { nonNullable: true }),
      landmark: new FormControl('', { nonNullable: true }),
    }),
    price: new FormControl<number | null>(null, { validators: [Validators.required, Validators.min(0.01)] }),
    currency: new FormControl<CurrencyCode>('USD', { nonNullable: true }),
    surfaceArea: new FormControl<number | null>(null, { validators: [Validators.min(0.01)] }),
    bedrooms: new FormControl<number | null>(null, { validators: [Validators.min(0)] }),
    bathrooms: new FormControl<number | null>(null, { validators: [Validators.min(0)] }),
  });

  ionViewWillEnter(): void {
    const id = this.id();
    if (!id) {
      return;
    }
    this.api.get(Number(id)).subscribe((p) => {
      this.loaded.set(p);
      const a = p.address;
      this.form.reset({
        title: p.title,
        transactionType: p.transactionType,
        propertyType: p.propertyType,
        description: p.description,
        address: {
          province: a.province,
          city: a.city,
          commune: a.commune ?? '',
          neighborhood: a.neighborhood,
          street: a.street ?? '',
          streetNumber: a.streetNumber ?? '',
          landmark: a.landmark ?? '',
        },
        price: p.price,
        currency: p.currency,
        surfaceArea: p.surfaceArea,
        bedrooms: p.bedrooms,
        bathrooms: p.bathrooms,
      });
    });
  }

  /** Message d'erreur d'un champ : celui du serveur s'il existe, sinon le message par défaut. */
  protected err(path: string, fallback: string): string {
    return (this.form.get(path)?.errors?.['server'] as string | undefined) ?? fallback;
  }

  protected previous(): void {
    this.step.update((s) => Math.max(0, s - 1));
  }

  protected next(): void {
    const invalid = STEP_FIELDS[this.step()].map((path) => this.form.get(path)!).filter((c) => c.invalid);
    if (invalid.length) {
      invalid.forEach((c) => c.markAsTouched());
      return;
    }
    if (!this.isLastStep()) {
      this.step.update((s) => s + 1);
      return;
    }
    this.save();
  }

  private save(): void {
    const v = this.form.getRawValue();
    const optional = (s: string) => s.trim() || null;
    const num = (x: number | string | null) => (x === null || x === '' ? null : Number(x));
    const body: PropertyRequest = {
      title: v.title.trim(),
      description: v.description.trim(),
      propertyType: v.propertyType,
      transactionType: v.transactionType,
      price: Number(v.price),
      currency: v.currency,
      surfaceArea: num(v.surfaceArea),
      bedrooms: num(v.bedrooms),
      bathrooms: num(v.bathrooms),
      address: {
        country: 'RDC',
        province: v.address.province.trim(),
        city: v.address.city.trim(),
        commune: optional(v.address.commune),
        neighborhood: v.address.neighborhood.trim(),
        street: optional(v.address.street),
        streetNumber: optional(v.address.streetNumber),
        landmark: optional(v.address.landmark),
      },
    };
    const id = this.id();
    const call = id ? this.api.update(Number(id), body) : this.api.create(body);
    this.saving.set(true);
    this.error.set(null);
    call.subscribe({
      next: (saved) => {
        this.saving.set(false);
        void this.notifier.success(id ? 'Annonce mise à jour.' : 'Annonce créée : ajoutez maintenant vos photos.');
        void this.router.navigate(['/proprietaire/annonces', saved.id], { replaceUrl: true });
      },
      error: (e: unknown) => {
        this.saving.set(false);
        const apiError = toApiError(e);
        if (applyFieldErrors(this.form, apiError)) {
          // Revient à la première étape contenant une erreur.
          const first = STEP_FIELDS.findIndex((fields) => fields.some((f) => this.form.get(f)?.invalid));
          this.step.set(Math.max(0, first));
        } else {
          this.error.set(apiError.message);
        }
      },
    });
  }
}
