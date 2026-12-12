import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import {
  IonButtons,
  IonContent,
  IonHeader,
  IonMenuButton,
  IonSearchbar,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToggle,
  IonToolbar,
} from '@ionic/angular';
import { Subject, debounceTime } from 'rxjs';

import { ROLES } from '../../core/api/labels';
import type { Role, UserResponse } from '../../core/api/models';
import { UserApi } from '../../core/api/user-api.service';
import { AuthStore } from '../../core/auth/auth.store';
import { Notifier } from '../../core/ui/notifier.service';
import { DateFrPipe } from '../shared/pipes';

@Component({
  selector: 'app-users',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonMenuButton,
    IonTitle,
    IonContent,
    IonSearchbar,
    IonSelect,
    IonSelectOption,
    IonToggle,
    DateFrPipe,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
        <ion-title>Utilisateurs</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="page">
        <div class="page-head">
          <div>
            <h1>Utilisateurs</h1>
            <p>{{ total() }} compte{{ total() > 1 ? 's' : '' }}</p>
          </div>
        </div>
        <div class="row" style="margin-bottom: 14px">
          <ion-searchbar
            style="flex: 1 1 320px; padding: 0"
            placeholder="Nom ou e-mail"
            [debounce]="0"
            [(ngModel)]="keyword"
            (ionInput)="search$.next()"
            aria-label="Rechercher un utilisateur"
          />
          <ion-select
            style="flex: 0 0 220px"
            fill="outline"
            interface="popover"
            label="Rôle"
            labelPlacement="floating"
            [(ngModel)]="role"
            (ionChange)="load()"
          >
            <ion-select-option [value]="null">Tous les rôles</ion-select-option>
            @for (r of roleList; track r[0]) {
              <ion-select-option [value]="r[0]">{{ r[1] }}</ion-select-option>
            }
          </ion-select>
        </div>

        <div class="panel table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Nom</th>
                <th>Contact</th>
                <th>Rôle</th>
                <th>Inscrit le</th>
                <th>Actif</th>
              </tr>
            </thead>
            <tbody>
              @for (user of users(); track user.id) {
                <tr>
                  <td>
                    <b>{{ user.firstName }} {{ user.lastName }}</b>
                  </td>
                  <td>
                    {{ user.email }}<br /><span class="muted">{{ user.phone }}</span>
                  </td>
                  <td>
                    <ion-select
                      interface="popover"
                      [value]="user.role"
                      [disabled]="user.id === me()"
                      [attr.aria-label]="'Rôle de ' + user.firstName"
                      (ionChange)="changeRole(user, $event.detail.value)"
                    >
                      @for (r of roleList; track r[0]) {
                        <ion-select-option [value]="r[0]">{{ r[1] }}</ion-select-option>
                      }
                    </ion-select>
                  </td>
                  <td>{{ user.createdAt | dateFr }}</td>
                  <td>
                    <ion-toggle
                      [checked]="user.enabled"
                      [disabled]="user.id === me()"
                      [attr.aria-label]="(user.enabled ? 'Désactiver ' : 'Activer ') + user.firstName"
                      (ionChange)="setEnabled(user, $event.detail.checked)"
                    />
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="5" class="muted">Aucun utilisateur trouvé.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </ion-content>
  `,
})
export class UsersPage {
  private readonly api = inject(UserApi);
  private readonly notifier = inject(Notifier);
  private readonly auth = inject(AuthStore);

  protected readonly roleList = Object.entries(ROLES) as [Role, string][];
  protected keyword = '';
  protected role: Role | null = null;
  protected readonly users = signal<UserResponse[]>([]);
  protected readonly total = signal(0);
  protected readonly me = (): number | undefined => this.auth.user()?.id;
  protected readonly search$ = new Subject<void>();

  constructor() {
    this.search$.pipe(debounceTime(300), takeUntilDestroyed(inject(DestroyRef))).subscribe(() => this.load());
  }

  ionViewWillEnter(): void {
    this.load();
  }

  protected load(): void {
    this.api.list({ role: this.role, keyword: this.keyword.trim() || null }, { size: 100 }).subscribe((page) => {
      this.users.set(page.content);
      this.total.set(page.totalElements);
    });
  }

  protected changeRole(user: UserResponse, role: Role): void {
    if (role === user.role) {
      return;
    }
    this.api.changeRole(user.id, role).subscribe({
      next: (updated) => {
        this.replace(updated);
        void this.notifier.success(`${updated.firstName} est maintenant ${ROLES[updated.role].toLowerCase()}.`);
      },
      error: () => this.replace({ ...user }), // remet l'ancienne valeur dans la liste
    });
  }

  protected setEnabled(user: UserResponse, enabled: boolean): void {
    this.api.setEnabled(user.id, enabled).subscribe({
      next: (updated) => {
        this.replace(updated);
        void this.notifier.success(enabled ? 'Compte activé.' : 'Compte désactivé : ses sessions sont fermées.');
      },
      error: () => this.replace({ ...user }),
    });
  }

  private replace(updated: UserResponse): void {
    this.users.update((list) => list.map((u) => (u.id === updated.id ? updated : u)));
  }
}
