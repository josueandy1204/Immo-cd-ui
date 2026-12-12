import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonButtons, IonContent, IonHeader, IonMenuButton, IonTitle, IonToolbar } from '@ionic/angular';
import { type Observable, forkJoin, map } from 'rxjs';

import { ROLES } from '../../core/api/labels';
import type { Property, Role } from '../../core/api/models';
import { PropertyApi } from '../../core/api/property-api.service';
import { UserApi } from '../../core/api/user-api.service';
import { VisitApi } from '../../core/api/visit-api.service';
import { Notifier } from '../../core/ui/notifier.service';
import { PricePipe, RelativeDatePipe } from '../shared/pipes';

import { ModerationActions } from './moderation-actions';

interface Stats {
  published: number;
  pending: number;
  closed: number;
  visits: number;
  pendingVisits: number;
  users: number;
}

/** Nombre total d'éléments d'une page (appel avec size=1). */
const total = (page$: Observable<{ totalElements: number }>): Observable<number> =>
  page$.pipe(map((p) => p.totalElements));

const ROLE_ORDER: Role[] = ['TENANT', 'BUYER', 'PROPERTY_OWNER', 'AGENT', 'AGENCY_OWNER', 'ADMIN'];

@Component({
  selector: 'app-admin-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonMenuButton,
    IonTitle,
    IonContent,
    IonButton,
    PricePipe,
    RelativeDatePipe,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
        <ion-title>Administration</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="page">
        <div class="page-head">
          <div>
            <h1>Tableau de bord</h1>
            <p>État de la plateforme en temps réel.</p>
          </div>
        </div>

        <div class="kpis">
          <div class="kpi">
            <small>Annonces en ligne</small><b>{{ stats()?.published ?? '–' }}</b>
          </div>
          <a class="kpi" [class.warn]="(stats()?.pending ?? 0) > 0" routerLink="/admin/moderation">
            <small>En attente de modération</small><b>{{ stats()?.pending ?? '–' }}</b>
          </a>
          <div class="kpi">
            <small>Vendues ou louées</small><b>{{ stats()?.closed ?? '–' }}</b>
          </div>
          <div class="kpi">
            <small>Demandes de visite</small><b>{{ stats()?.visits ?? '–' }}</b>
            <small>dont {{ stats()?.pendingVisits ?? '–' }} sans réponse</small>
          </div>
          <a class="kpi" routerLink="/admin/utilisateurs"
            ><small>Comptes</small><b>{{ stats()?.users ?? '–' }}</b></a
          >
        </div>

        <div class="grid-2" style="grid-template-columns: repeat(auto-fit, minmax(340px, 1fr))">
          <section class="panel">
            <h2>File de modération</h2>
            <div class="stack">
              @for (p of queue(); track p.id) {
                <div
                  class="row"
                  style="justify-content: space-between; border-bottom: 1px solid var(--immo-line); padding-bottom: 10px"
                >
                  <div>
                    <a [routerLink]="['/annonces', p.id]"
                      ><b>{{ p.title }}</b></a
                    >
                    <div class="muted" style="font-size: 0.88rem">
                      {{ p.address.city }} · {{ p.price | price: p.currency : p.transactionType }} ·
                      {{ p.owner.fullName }} ·
                      {{ p.createdAt | relative }}
                    </div>
                  </div>
                  <div class="row">
                    <ion-button size="small" fill="outline" color="danger" (click)="reject(p)">Rejeter</ion-button>
                    <ion-button size="small" (click)="approve(p)">Valider</ion-button>
                  </div>
                </div>
              } @empty {
                <p class="muted">Rien à modérer : bravo.</p>
              }
            </div>
            <a routerLink="/admin/moderation">Ouvrir la file complète →</a>
          </section>

          <section class="panel">
            <h2>Comptes par rôle</h2>
            <div class="bars">
              @for (row of roleRows(); track row.role) {
                <div class="bar">
                  <span>{{ row.label }}</span>
                  <div class="track"><div class="fill" [style.width.%]="row.share"></div></div>
                  <b>{{ row.count }}</b>
                </div>
              }
            </div>
          </section>
        </div>
      </div>
    </ion-content>
  `,
})
export class AdminDashboardPage {
  private readonly properties = inject(PropertyApi);
  private readonly users = inject(UserApi);
  private readonly visits = inject(VisitApi);
  private readonly moderation = inject(ModerationActions);
  private readonly notifier = inject(Notifier);

  protected readonly stats = signal<Stats | null>(null);
  protected readonly queue = signal<Property[]>([]);
  private readonly roleCounts = signal<Partial<Record<Role, number>>>({});

  protected readonly roleRows = computed(() => {
    const counts = this.roleCounts();
    const max = Math.max(1, ...Object.values(counts).map((n) => n ?? 0));
    return ROLE_ORDER.map((role) => ({
      role,
      label: ROLES[role],
      count: counts[role] ?? 0,
      share: ((counts[role] ?? 0) / max) * 100,
    }));
  });

  ionViewWillEnter(): void {
    forkJoin({
      published: total(this.properties.moderation('PUBLISHED', {}, { size: 1 })),
      pending: total(this.properties.moderation('PENDING', {}, { size: 1 })),
      sold: total(this.properties.moderation('SOLD', {}, { size: 1 })),
      rented: total(this.properties.moderation('RENTED', {}, { size: 1 })),
      visits: total(this.visits.received({}, { size: 1 })),
      pendingVisits: total(this.visits.received({ status: 'PENDING' }, { size: 1 })),
      users: total(this.users.list({}, { size: 1 })),
    }).subscribe((s) =>
      this.stats.set({
        published: s.published,
        pending: s.pending,
        closed: s.sold + s.rented,
        visits: s.visits,
        pendingVisits: s.pendingVisits,
        users: s.users,
      }),
    );

    forkJoin(
      ROLE_ORDER.map((role) => total(this.users.list({ role }, { size: 1 })).pipe(map((n) => [role, n] as const))),
    ).subscribe((pairs) => this.roleCounts.set(Object.fromEntries(pairs)));

    this.loadQueue();
  }

  protected approve(p: Property): void {
    this.moderation.approve(p).subscribe(() => {
      void this.notifier.success('Annonce publiée.');
      this.loadQueue();
    });
  }

  protected reject(p: Property): void {
    this.moderation.reject(p).subscribe(() => {
      void this.notifier.success('Annonce rejetée.');
      this.loadQueue();
    });
  }

  private loadQueue(): void {
    this.properties
      .moderation('PENDING', {}, { size: 5, sort: 'createdAt,asc' })
      .subscribe((page) => this.queue.set(page.content));
  }
}
