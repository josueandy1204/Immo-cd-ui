import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonInputPasswordToggle,
  IonToolbar,
} from '@ionic/angular';

import type { Role } from '../../core/api/models';
import { AuthStore } from '../../core/auth/auth.store';
import { homeFor } from '../../core/auth/guards';
import { applyFieldErrors, toApiError } from '../../core/http/api-error';

interface RoleOption {
  role: Role;
  title: string;
  hint: string;
}

/** Mêmes règles que RegisterRequest côté API (pour afficher les erreurs avant l'envoi). */
const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).+$/;
const PHONE_PATTERN = /^\+?[0-9 ()-]{7,20}$/;

@Component({
  selector: 'app-register',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonContent,
    IonInput,
    IonInputPasswordToggle,
    IonButton,
  ],
  template: `
    <ion-header class="ion-no-border">
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button defaultHref="/" text="Retour" /></ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="page page--narrow">
        <div class="panel auth-card">
          <h1>Créer un compte</h1>
          <p class="muted">Gratuit, en une minute.</p>

          <form class="form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <fieldset style="border: 0; padding: 0; margin: 0">
              <legend style="font-weight: 650; margin-bottom: 8px">Je souhaite…</legend>
              <div class="role-choice">
                @for (option of options; track option.role) {
                  <button
                    type="button"
                    [class.selected]="form.controls.role.value === option.role"
                    [attr.aria-pressed]="form.controls.role.value === option.role"
                    (click)="form.controls.role.setValue(option.role)"
                  >
                    <b>{{ option.title }}</b>
                    <small>{{ option.hint }}</small>
                  </button>
                }
              </div>
            </fieldset>

            <div class="two">
              <ion-input
                formControlName="firstName"
                autocomplete="given-name"
                label="Prénom"
                labelPlacement="stacked"
                fill="outline"
                errorText="Le prénom est obligatoire."
              />
              <ion-input
                formControlName="lastName"
                autocomplete="family-name"
                label="Nom"
                labelPlacement="stacked"
                fill="outline"
                errorText="Le nom est obligatoire."
              />
            </div>
            <ion-input
              formControlName="email"
              type="email"
              autocomplete="email"
              inputmode="email"
              label="Adresse e-mail"
              labelPlacement="stacked"
              fill="outline"
              [errorText]="errorOf('email', 'Saisissez une adresse e-mail valide.')"
            />
            <ion-input
              formControlName="phone"
              type="tel"
              autocomplete="tel"
              inputmode="tel"
              label="Téléphone (facultatif)"
              labelPlacement="stacked"
              fill="outline"
              placeholder="+243 970 000 000"
              errorText="Numéro invalide."
            />
            <ion-input
              formControlName="password"
              type="password"
              autocomplete="new-password"
              label="Mot de passe"
              labelPlacement="stacked"
              fill="outline"
              helperText="8 caractères minimum, avec au moins une lettre et un chiffre."
              errorText="8 caractères minimum, avec au moins une lettre et un chiffre."
            >
              <ion-input-password-toggle slot="end" />
            </ion-input>

            @if (error()) {
              <div class="notice danger" role="alert">{{ error() }}</div>
            }
            <ion-button type="submit" expand="block" [disabled]="sending()">Créer mon compte</ion-button>
          </form>
          <p class="muted" style="margin-top: 18px">Déjà inscrit ? <a routerLink="/connexion">Se connecter</a></p>
        </div>
      </div>
    </ion-content>
  `,
})
export class RegisterPage {
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  protected readonly options: RoleOption[] = [
    { role: 'TENANT', title: 'Louer', hint: 'Je cherche un logement à louer' },
    { role: 'BUYER', title: 'Acheter', hint: 'Je cherche un bien à acheter' },
    { role: 'PROPERTY_OWNER', title: 'Publier mes biens', hint: 'Je suis propriétaire' },
    { role: 'AGENT', title: 'Agent', hint: 'Je suis agent immobilier' },
    { role: 'AGENCY_OWNER', title: 'Agence', hint: 'Je gère une agence' },
  ];

  protected readonly sending = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly form = new FormGroup({
    role: new FormControl<Role>('TENANT', { nonNullable: true }),
    firstName: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(100)] }),
    lastName: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(100)] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    phone: new FormControl('', { nonNullable: true, validators: [Validators.pattern(PHONE_PATTERN)] }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.minLength(8),
        Validators.maxLength(72),
        Validators.pattern(PASSWORD_PATTERN),
      ],
    }),
  });

  /** Message du serveur s'il y en a un (ex. e-mail déjà utilisé), sinon le message par défaut. */
  protected errorOf(field: 'email', fallback: string): string {
    return (this.form.controls[field].errors?.['server'] as string | undefined) ?? fallback;
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.sending.set(true);
    this.error.set(null);
    this.auth.register({ ...value, phone: value.phone.trim() || null }).subscribe({
      next: (user) => {
        this.sending.set(false);
        void this.router.navigateByUrl(homeFor(user.role), { replaceUrl: true });
      },
      error: (e: unknown) => {
        this.sending.set(false);
        const apiError = toApiError(e);
        if (apiError.code === 'EMAIL_ALREADY_USED') {
          this.form.controls.email.setErrors({ server: apiError.message });
          this.form.controls.email.markAsTouched();
        } else if (!applyFieldErrors(this.form, apiError)) {
          this.error.set(apiError.message);
        }
      },
    });
  }
}
