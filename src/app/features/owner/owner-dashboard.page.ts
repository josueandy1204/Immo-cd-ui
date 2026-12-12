import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButtons, IonContent, IonHeader, IonMenuButton, IonTitle, IonToolbar } from '@ionic/angular';
import { forkJoin, map } from 'rxjs';

import type { PropertyStatus, VisitRequest } from '../../core/api/models';
import { PropertyApi } from '../../core/api/property-api.service';
import { VisitApi } from '../../core/api/visit-api.service';
import { AuthStore } from '../../core/auth/auth.store';
import { DateFrPipe } from '../shared/pipes';

type Counts = Record<PropertyStatus, number>;
const STATUSES: PropertyStatus[] = ['PUBLISHED', 'PENDING', 'RESERVED', 'REJECTED', 'SOLD', 'RENTED'];

@Component({
  selector: 'app-owner-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IonHeader, IonToolbar, IonButtons, IonMenuButton, IonTitle, IonContent, DateFrPipe],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
        <ion-title>Tableau de bord</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="page">
        <div class="page-head">
          <div>
            <h1>Bonjour {{ auth.user()?.firstName }}</h1>
            <p>Vos annonces et les demandes de visite en un coup d'œil.</p>
          </div>
          <a class="btn btn--primary" routerLink="/proprietaire/nouvelle">Publier une annonce</a>
        </div>

        <div class="kpis">
          <a class="kpi" routerLink="/proprietaire/annonces" [queryParams]="{ statut: 'PUBLISHED' }">
            <small>En ligne</small><b>{{ counts()?.PUBLISHED ?? '–' }}</b>
          </a>
          <a
            class="kpi"
            [class.warn]="(counts()?.PENDING ?? 0) > 0"
            routerLink="/proprietaire/annonces"
            [queryParams]="{ statut: 'PENDING' }"
          >
            <small>En attente de validation</small><b>{{ counts()?.PENDING ?? '–' }}</b>
          </a>
          <a class="kpi" [class.warn]="pendingVisits() > 0" routerLink="/proprietaire/visites">
            <small>Visites à traiter</small><b>{{ pendingVisits() }}</b>
          </a>
          <a class="kpi" routerLink="/proprietaire/annonces" [queryParams]="{ statut: 'CLOSED' }">
            <small>Vendues ou louées</small><b>{{ closed() }}</b>
          </a>
        </div>

        @if ((counts()?.REJECTED ?? 0) > 0) {
          <div class="notice danger">
            {{ counts()?.REJECTED }} annonce(s) rejetée(s) : corrigez-les pour les soumettre à nouveau.
            <a routerLink="/proprietaire/annonces" [queryParams]="{ statut: 'REJECTED' }">Voir</a>
          </div>
        }

        <div class="panel">
          <h2>Dernières demandes de visite</h2>
          @for (visit of recentVisits(); track visit.id) {
            <p>
              <b>{{ visit.requester.fullName }}</b> souhaite visiter
              <a [routerLink]="['/annonces', visit.property.id]">{{ visit.property.title }}</a>
              le {{ visit.preferredAt | dateFr: true }}
            </p>
          } @empty {
            <p class="muted">Aucune demande en attente.</p>
          }
          <a routerLink="/proprietaire/visites">Gérer les visites →</a>
        </div>
      </div>
    </ion-content>
  `,
})
export class OwnerDashboardPage {
  private readonly properties = inject(PropertyApi);
  private readonly visits = inject(VisitApi);
  protected readonly auth = inject(AuthStore);

  protected readonly counts = signal<Counts | null>(null);
  protected readonly closed = (): number => (this.counts()?.SOLD ?? 0) + (this.counts()?.RENTED ?? 0);
  protected readonly pendingVisits = signal(0);
  protected readonly recentVisits = signal<VisitRequest[]>([]);

  ionViewWillEnter(): void {
    // Un appel par statut (taille 1) : on ne lit que totalElements.
    forkJoin(
      STATUSES.map((status) =>
        this.properties.mine(status, { size: 1 }).pipe(map((p) => [status, p.totalElements] as const)),
      ),
    ).subscribe((pairs) => this.counts.set(Object.fromEntries(pairs) as Counts));

    this.visits.received({ status: 'PENDING' }, { size: 5, sort: 'createdAt,desc' }).subscribe((page) => {
      this.pendingVisits.set(page.totalElements);
      this.recentVisits.set(page.content);
    });
  }
}
