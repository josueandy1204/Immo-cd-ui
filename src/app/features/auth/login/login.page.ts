import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonButton, IonContent, IonInput, IonItem, IonList, IonNote, IonSpinner, IonText } from '@ionic/angular';

import { AuthService } from '../../../core/services/auth.service';
import { getErrorMessage } from '../../../core/utils/http-error';
import { GoogleButtonComponent } from '../../../shared/components/google-button.component';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    IonContent,
    IonList,
    IonItem,
    IonInput,
    IonNote,
    IonText,
    IonButton,
    IonSpinner,
    GoogleButtonComponent,
  ],
})
export class LoginPage {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  get f(): typeof this.form.controls {
    return this.form.controls;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.start();
    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => this.done(),
      error: (error: unknown) => this.fail(error),
    });
  }

  onGoogle(idToken: string): void {
    this.start();
    this.auth.loginWithGoogle(idToken).subscribe({
      next: () => this.done(),
      error: (error: unknown) => this.fail(error),
    });
  }

  private start(): void {
    this.loading.set(true);
    this.error.set(null);
  }

  private done(): void {
    this.loading.set(false);
    this.auth.navigateAfterAuth(this.route.snapshot.queryParamMap.get('returnUrl'));
  }

  private fail(error: unknown): void {
    this.error.set(getErrorMessage(error));
    this.loading.set(false);
  }
}
