import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  IonAvatar,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonInputPasswordToggle,
  IonMenuButton,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { fileUrl } from '../../core/api/api-url';
import { ROLES } from '../../core/api/labels';
import { UserApi } from '../../core/api/user-api.service';
import { AuthStore } from '../../core/auth/auth.store';
import { applyFieldErrors, toApiError } from '../../core/http/api-error';
import { Notifier } from '../../core/ui/notifier.service';
import { DateFrPipe } from '../shared/pipes';

const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).+$/;

@Component({
  selector: 'app-account',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonMenuButton,
    IonTitle,
    IonContent,
    IonInput,
    IonInputPasswordToggle,
    IonButton,
    IonAvatar,
    IonIcon,
    DateFrPipe,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
        <ion-title>Mon compte</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="page" style="max-width: 860px">
        @if (auth.user(); as user) {
          <div class="page-head">
            <div class="row" style="gap: 16px">
              <ion-avatar
                style="width: 72px; height: 72px; background: var(--immo-teal-soft); display: grid; place-items: center"
              >
                @if (avatar(); as src) {
                  <img [src]="src" alt="Votre photo de profil" />
                } @else {
                  <ion-icon name="person-outline" style="font-size: 2rem" aria-hidden="true" />
                }
              </ion-avatar>
              <div>
                <h1>{{ user.firstName }} {{ user.lastName }}</h1>
                <p>{{ roleLabel() }} · membre depuis le {{ user.createdAt | dateFr }}</p>
              </div>
            </div>
            <div class="row">
              <label class="btn btn--ghost">
                <input type="file" accept="image/jpeg,image/png,image/webp" hidden (change)="uploadPhoto($event)" />
                <ion-icon name="camera-outline" aria-hidden="true" /> Changer la photo
              </label>
              @if (user.profilePhotoUrl) {
                <ion-button fill="clear" color="danger" (click)="deletePhoto()">Retirer</ion-button>
              }
            </div>
          </div>

          <div class="grid-2">
            <section class="panel">
              <h2>Profil</h2>
              <form class="form" [formGroup]="profile" (ngSubmit)="saveProfile()" novalidate>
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
                <ion-input
                  formControlName="phone"
                  type="tel"
                  autocomplete="tel"
                  label="Téléphone"
                  labelPlacement="stacked"
                  fill="outline"
                  errorText="Numéro invalide."
                />
                <ion-input
                  [value]="user.email"
                  label="Adresse e-mail"
                  labelPlacement="stacked"
                  fill="outline"
                  [readonly]="true"
                  helperText="L'adresse e-mail ne peut pas être modifiée."
                />
                <ion-button type="submit" [disabled]="profile.pristine">Enregistrer</ion-button>
              </form>
            </section>

            <section class="panel">
              <h2>Mot de passe</h2>
              <form class="form" [formGroup]="password" (ngSubmit)="changePassword()" novalidate>
                <ion-input
                  formControlName="currentPassword"
                  type="password"
                  autocomplete="current-password"
                  label="Mot de passe actuel"
                  labelPlacement="stacked"
                  fill="outline"
                  [errorText]="currentError()"
                >
                  <ion-input-password-toggle slot="end" />
                </ion-input>
                <ion-input
                  formControlName="newPassword"
                  type="password"
                  autocomplete="new-password"
                  label="Nouveau mot de passe"
                  labelPlacement="stacked"
                  fill="outline"
                  errorText="8 caractères minimum, avec au moins une lettre et un chiffre."
                >
                  <ion-input-password-toggle slot="end" />
                </ion-input>
                <p class="muted" style="margin: 0; font-size: 0.88rem">Vos autres appareils seront déconnectés.</p>
                <ion-button type="submit">Changer le mot de passe</ion-button>
              </form>
            </section>
          </div>

          <div class="panel" style="margin-top: 18px">
            <ion-button fill="outline" color="danger" (click)="auth.logout()">
              <ion-icon slot="start" name="log-out-outline" aria-hidden="true" /> Se déconnecter
            </ion-button>
          </div>
        }
      </div>
    </ion-content>
  `,
})
export class AccountPage {
  private readonly api = inject(UserApi);
  private readonly notifier = inject(Notifier);
  protected readonly auth = inject(AuthStore);

  protected readonly avatar = computed(() => fileUrl(this.auth.user()?.profilePhotoUrl));
  protected readonly roleLabel = computed(() => {
    const role = this.auth.role();
    return role ? ROLES[role] : '';
  });
  private readonly currentServerError = signal<string | null>(null);
  protected readonly currentError = computed(
    () => this.currentServerError() ?? 'Le mot de passe actuel est obligatoire.',
  );

  protected readonly profile = new FormGroup({
    firstName: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(100)] }),
    lastName: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(100)] }),
    phone: new FormControl('', { nonNullable: true, validators: [Validators.pattern(/^\+?[0-9 ()-]{7,20}$/)] }),
  });

  protected readonly password = new FormGroup({
    currentPassword: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    newPassword: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.minLength(8),
        Validators.maxLength(72),
        Validators.pattern(PASSWORD_PATTERN),
      ],
    }),
  });

  ionViewWillEnter(): void {
    const user = this.auth.user();
    if (user) {
      this.profile.reset({ firstName: user.firstName, lastName: user.lastName, phone: user.phone ?? '' });
    }
  }

  protected saveProfile(): void {
    if (this.profile.invalid) {
      this.profile.markAllAsTouched();
      return;
    }
    const v = this.profile.getRawValue();
    this.api
      .updateMe({ firstName: v.firstName.trim(), lastName: v.lastName.trim(), phone: v.phone.trim() || null })
      .subscribe({
        next: (user) => {
          this.auth.updateUser(user);
          this.profile.markAsPristine();
          void this.notifier.success('Profil mis à jour.');
        },
        error: (e: unknown) => applyFieldErrors(this.profile, toApiError(e)),
      });
  }

  protected changePassword(): void {
    if (this.password.invalid) {
      this.password.markAllAsTouched();
      return;
    }
    this.currentServerError.set(null);
    this.api.changePassword(this.password.getRawValue()).subscribe({
      next: (res) => {
        void this.auth.apply(res); // nouveaux jetons pour cette session
        this.password.reset();
        void this.notifier.success('Mot de passe changé. Vos autres appareils ont été déconnectés.');
      },
      error: (e: unknown) => {
        const apiError = toApiError(e);
        if (apiError.code === 'INVALID_PASSWORD') {
          this.currentServerError.set(apiError.message);
          this.password.controls.currentPassword.setErrors({ server: apiError.message });
          this.password.controls.currentPassword.markAsTouched();
        } else {
          applyFieldErrors(this.password, apiError);
        }
      },
    });
  }

  protected uploadPhoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      void this.notifier.error('Photo trop lourde : 8 Mo maximum.');
      return;
    }
    this.api.uploadPhoto(file).subscribe((user) => {
      this.auth.updateUser(user);
      void this.notifier.success('Photo de profil mise à jour.');
    });
  }

  protected deletePhoto(): void {
    this.api.deletePhoto().subscribe((user) => this.auth.updateUser(user));
  }
}
