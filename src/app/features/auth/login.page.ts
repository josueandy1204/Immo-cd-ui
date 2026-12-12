import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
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

import { AuthStore } from '../../core/auth/auth.store';
import { homeFor } from '../../core/auth/guards';
import { applyFieldErrors, toApiError } from '../../core/http/api-error';

@Component({
  selector: 'app-login',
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
          <h1>Connexion</h1>
          <p class="muted">Heureux de vous revoir sur Immo CD.</p>
          <form class="form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <ion-input
              formControlName="email"
              type="email"
              autocomplete="email"
              inputmode="email"
              label="Adresse e-mail"
              labelPlacement="stacked"
              fill="outline"
              errorText="Saisissez une adresse e-mail valide."
            />
            <ion-input
              formControlName="password"
              type="password"
              autocomplete="current-password"
              label="Mot de passe"
              labelPlacement="stacked"
              fill="outline"
              errorText="Le mot de passe est obligatoire."
            >
              <ion-input-password-toggle slot="end" />
            </ion-input>
            @if (error()) {
              <div class="notice danger" role="alert">{{ error() }}</div>
            }
            <ion-button type="submit" expand="block" [disabled]="sending()">Se connecter</ion-button>
          </form>
          <p class="muted" style="margin-top: 18px">
            Pas encore de compte ? <a routerLink="/inscription">Créer un compte</a>
          </p>
        </div>
      </div>
    </ion-content>
  `,
})
export class LoginPage {
  /** Page demandée avant la connexion (?redirect=…). */
  readonly redirect = input<string>();

  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  protected readonly sending = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly form = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.sending.set(true);
    this.error.set(null);
    this.auth.login(this.form.getRawValue()).subscribe({
      next: (user) => {
        this.sending.set(false);
        const target = this.redirect()?.startsWith('/') ? this.redirect()! : homeFor(user.role);
        void this.router.navigateByUrl(target, { replaceUrl: true });
      },
      error: (e: unknown) => {
        this.sending.set(false);
        const apiError = toApiError(e);
        if (!applyFieldErrors(this.form, apiError)) {
          this.error.set(apiError.message);
        }
      },
    });
  }
}
