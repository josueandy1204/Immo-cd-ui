import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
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
  ModalController,
} from '@ionic/angular';

import { fileUrl } from '../../core/api/api-url';
import { PROPERTY_TYPES, ROLES, TRANSACTIONS } from '../../core/api/labels';
import type { Property } from '../../core/api/models';
import { PropertyApi } from '../../core/api/property-api.service';
import { AuthStore } from '../../core/auth/auth.store';
import { toApiError } from '../../core/http/api-error';
import { FavoritesStore } from '../../core/state/favorites.store';
import { EmptyStateComponent } from '../../features/shared/empty-state.component';
import { DateFrPipe, LabelPipe, PricePipe } from '../../features/shared/pipes';
import { StatusBadgeComponent } from '../../features/shared/status-badge.component';

import { VisitRequestModalComponent } from './visit-request-modal.component';


@Component({
  selector: 'app-property-detail',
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
    PricePipe,
    DateFrPipe,
    LabelPipe,
    StatusBadgeComponent,
    EmptyStateComponent
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button defaultHref="/annonces" text="Retour" /></ion-buttons>
        <ion-title>{{ property()?.title ?? 'Annonce' }}</ion-title>
        @if (property(); as p) {
          <ion-buttons slot="end">
            <ion-button (click)="share(p)" aria-label="Partager l'annonce">
              <ion-icon slot="icon-only" name="share-social-outline" aria-hidden="true" />
            </ion-button>
          </ion-buttons>
        }
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div class="page">
        @if (loading()) {
          <div class="ion-text-center ion-padding"><ion-spinner aria-label="Chargement" /></div>
        } @else if (notFound()) {
          <app-empty-state icon="home-outline" title="Annonce introuvable" message="Elle a peut-être été retirée.">
            <a class="btn btn--primary" routerLink="/annonces">Voir les annonces</a>
          </app-empty-state>
        } @else if (property(); as p) {
          @if (canManage()) {
            <div class="notice" [class.danger]="p.status === 'REJECTED'" [class.info]="p.status === 'PUBLISHED'">
              Statut : <b>{{ p.status | label: statuses }}</b>.
              @if (p.status === 'PENDING') {
                Cette annonce est visible par vous seul jusqu'à sa validation.
              }
              @if (p.rejectionReason) {
                Motif du rejet : {{ p.rejectionReason }}
              }
              <a [routerLink]="['/proprietaire/annonces', p.id]">Gérer l'annonce</a>
            </div>
          }

          <div class="gallery" role="region" aria-label="Photos du bien" #gallery>
            @for (photo of p.photoDetails; track photo.id; let i = $index) {
              <img
                [src]="url(photo.url)"
                [alt]="'Photo ' + (i + 1) + ' sur ' + p.photoDetails.length + ' : ' + p.title"
              />
            } @empty {
              <div class="property-card__placeholder"><ion-icon name="images-outline" aria-hidden="true" /></div>
            }
          </div>
          @if (p.photoDetails.length > 1) {
            <div class="thumbs">
              @for (photo of p.photoDetails; track photo.id; let i = $index) {
                <button
                  type="button"
                  [class.active]="i === current()"
                  [attr.aria-label]="'Afficher la photo ' + (i + 1)"
                  (click)="goTo(gallery, i)"
                >
                  <img [src]="url(photo.thumbnailUrl)" alt="" />
                </button>
              }
            </div>
          }

          <div class="detail-layout">
            <section>
              <div class="row">
                <span class="status-badge tone-primary">{{ p.transactionType | label: transactions }}</span>
                <span class="status-badge tone-medium">{{ p.propertyType | label: types }}</span>
                @if (p.status !== 'PUBLISHED') {
                  <app-status-badge [status]="p.status" />
                }
              </div>
              <h1 class="detail-title">{{ p.title }}</h1>
              <p class="muted">
                <ion-icon name="location-outline" aria-hidden="true" style="vertical-align: -2px" /> {{ address() }}
              </p>

              <div class="facts">
                @if (p.bedrooms !== null) {
                  <div>
                    <small>Chambres</small><b>{{ p.bedrooms }}</b>
                  </div>
                }
                @if (p.bathrooms !== null) {
                  <div>
                    <small>Salles de bain</small><b>{{ p.bathrooms }}</b>
                  </div>
                }
                @if (p.surfaceArea) {
                  <div>
                    <small>Surface</small><b>{{ p.surfaceArea }} m²</b>
                  </div>
                }
                <div>
                  <small>Publiée le</small><b>{{ p.createdAt | dateFr }}</b>
                </div>
              </div>

              <h2 class="section-title">Description</h2>
              <p class="description">{{ p.description }}</p>

              @if (p.address.landmark) {
                <h2 class="section-title">Point de repère</h2>
                <p>{{ p.address.landmark }}</p>
              }
            </section>

            <aside class="panel contact-card" aria-label="Contact">
              <p class="price">{{ p.price | price: p.currency : p.transactionType }}</p>
              <p class="muted">{{ p.transactionType === 'RENT' ? 'Loyer mensuel' : 'Prix de vente' }}</p>

              <div class="owner">
                <ion-icon name="person-circle-outline" style="font-size: 2.4rem" aria-hidden="true" />
                <div>
                  <b>{{ p.owner.fullName }}</b>
                  <div class="muted">{{ p.owner.role | label: roles }}</div>
                </div>
              </div>

              <div class="stack">
                @if (visitHint(); as hint) {
                  <p class="muted" style="margin: 0">{{ hint }}</p>
                } @else {
                  <ion-button expand="block" (click)="requestVisit(p)">
                    <ion-icon slot="start" name="calendar-outline" aria-hidden="true" />
                    Demander une visite
                  </ion-button>
                }
                @if (auth.isSeeker()) {
                  <ion-button expand="block" fill="outline" (click)="favorites.toggle(p.id)">
                    <ion-icon
                      slot="start"
                      [name]="favorites.has(p.id) ? 'heart' : 'heart-outline'"
                      aria-hidden="true"
                    />
                    {{ favorites.has(p.id) ? 'Dans vos favoris' : 'Ajouter aux favoris' }}
                  </ion-button>
                }
                @if (p.owner.phone) {
                  @if (showPhone()) {
                    <a class="btn btn--ghost" [href]="'tel:' + p.owner.phone">
                      <ion-icon name="call-outline" aria-hidden="true" /> {{ p.owner.phone }}
                    </a>
                  } @else {
                    <ion-button expand="block" fill="clear" (click)="showPhone.set(true)"
                      >Afficher le numéro</ion-button
                    >
                  }
                }
              </div>
            </aside>
          </div>
        }
      </div>
    </ion-content>
  `,
})
export class PropertyDetailPage {
  /** Paramètre de route « :id » (liaison automatique des entrées). */
  readonly id = input.required<string>();

  private readonly api = inject(PropertyApi);
  private readonly modals = inject(ModalController);
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  protected readonly auth = inject(AuthStore);
  protected readonly favorites = inject(FavoritesStore);

  protected readonly statuses = {
    PENDING: 'En attente de validation',
    PUBLISHED: 'Publiée',
    RESERVED: 'Réservée',
    SOLD: 'Vendue',
    RENTED: 'Louée',
    REJECTED: 'Rejetée',
  };
  protected readonly transactions = TRANSACTIONS;
  protected readonly types = PROPERTY_TYPES;
  protected readonly roles = ROLES;

  protected readonly property = signal<Property | null>(null);
  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly current = signal(0);
  protected readonly showPhone = signal(false);

  protected readonly address = computed(() => {
    const a = this.property()?.address;
    if (!a) {
      return '';
    }
    const street = [a.streetNumber, a.street].filter(Boolean).join(' ');
    return [street, a.neighborhood, a.commune, a.city, a.province].filter(Boolean).join(', ');
  });

  protected readonly canManage = computed(() => {
    const p = this.property();
    const user = this.auth.user();
    return !!p && !!user && (user.role === 'ADMIN' || user.id === p.owner.id);
  });

  /** Explique pourquoi la demande de visite n'est pas proposée ; null si elle l'est. */
  protected readonly visitHint = computed<string | null>(() => {
    const p = this.property();
    if (!p) {
      return null;
    }
    if (p.status !== 'PUBLISHED') {
      return "Ce bien n'est plus disponible à la visite.";
    }
    if (!this.auth.isAuthenticated()) {
      return null; // le bouton mène à la connexion
    }
    const role = this.auth.role();
    if (this.canManage()) {
      return "Vous êtes l'annonceur de ce bien.";
    }
    if (role === 'TENANT' && p.transactionType !== 'RENT') {
      return 'Ce bien est à vendre : les demandes de visite sont réservées aux comptes acheteurs.';
    }
    if (role === 'BUYER' && p.transactionType !== 'SALE') {
      return 'Ce bien est à louer : les demandes de visite sont réservées aux comptes locataires.';
    }
    if (role !== 'TENANT' && role !== 'BUYER') {
      return 'Les demandes de visite sont réservées aux locataires et aux acheteurs.';
    }
    return null;
  });

  ionViewWillEnter(): void {
    this.loading.set(true);
    this.api.get(Number(this.id())).subscribe({
      next: (p) => {
        this.property.set(p);
        this.title.setTitle(`${p.title} — Immo CD`);
        this.loading.set(false);
      },
      error: (e: unknown) => {
        this.notFound.set(toApiError(e).status === 404);
        this.loading.set(false);
      },
    });
  }

  protected url(path: string): string {
    return fileUrl(path) ?? '';
  }

  protected goTo(gallery: HTMLElement, index: number): void {
    this.current.set(index);
    gallery.scrollTo({ left: gallery.clientWidth * index, behavior: 'smooth' });
  }

  protected async requestVisit(p: Property): Promise<void> {
    if (!this.auth.isAuthenticated()) {
      await this.router.navigate(['/connexion'], { queryParams: { redirect: this.router.url } });
      return;
    }
    const modalVisit = await this.modals.create({
      component: VisitRequestModalComponent,
      componentProps: { property: p },
      breakpoints: [0, 0.85],
      initialBreakpoint: 0.85,
    });
    await modalVisit.present();
  }

  protected async share(p: Property): Promise<void> {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: p.title, url }).catch(() => undefined);
    } else {
      await navigator.clipboard?.writeText(url);
    }
  }
}
