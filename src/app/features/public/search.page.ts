import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  type InfiniteScrollCustomEvent,
  IonBadge,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInfiniteScroll,
  IonInfiniteScrollContent,
  IonMenuButton,
  IonModal,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import type { Property, SearchCriteria } from '../../core/api/models';
import { PropertyApi } from '../../core/api/property-api.service';
import { SeekerApi } from '../../core/api/seeker-api.service';
import { AuthStore } from '../../core/auth/auth.store';
import { Notifier } from '../../core/ui/notifier.service';
import { EmptyStateComponent } from '../../features/shared/empty-state.component';
import { PropertyCardComponent } from '../../features/shared/property-card.component';

import { countActive, criteriaFromParams, criteriaToParams } from './search-filters';
import { SearchFiltersComponent } from './search-filters.component';

const PAGE_SIZE = 12;

@Component({
  selector: 'app-search',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonMenuButton,
    IonTitle,
    IonContent,
    IonButton,
    IonIcon,
    IonBadge,
    IonModal,
    IonSelect,
    IonSelectOption,
    IonInfiniteScroll,
    IonInfiniteScrollContent,
    PropertyCardComponent,
    SearchFiltersComponent,
    EmptyStateComponent,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
        <ion-title>Rechercher un bien</ion-title>
        <ion-buttons slot="end" class="ion-hide-lg-up">
          <ion-button id="open-filters" aria-label="Filtres">
            <ion-icon slot="icon-only" name="filter-outline" aria-hidden="true" />
            @if (activeCount()) {
              <ion-badge color="primary">{{ activeCount() }}</ion-badge>
            }
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div class="page">
        <div class="search-layout">
          <aside class="filters-panel panel" aria-label="Filtres">
            <h2>Filtres</h2>
            <app-search-filters [criteria]="criteria()" (apply)="applyCriteria($event)" />
          </aside>

          <section>
            <div class="page-head">
              <div>
                <h1>{{ heading() }}</h1>
                <p aria-live="polite">
                  @if (!loading()) {
                    {{ total() }} annonce{{ total() > 1 ? 's' : '' }} trouvée{{ total() > 1 ? 's' : '' }}
                  }
                </p>
              </div>
              <div class="row">
                @if (auth.isSeeker() && activeCount()) {
                  <ion-button fill="outline" size="small" (click)="saveSearch()">
                    <ion-icon slot="start" name="notifications-outline" aria-hidden="true" />
                    Créer une alerte
                  </ion-button>
                }
                <ion-select
                  aria-label="Trier par"
                  interface="popover"
                  fill="outline"
                  [ngModel]="sort()"
                  (ngModelChange)="changeSort($event)"
                >
                  <ion-select-option value="createdAt,desc">Plus récentes</ion-select-option>
                  <ion-select-option value="price,asc">Prix croissant</ion-select-option>
                  <ion-select-option value="price,desc">Prix décroissant</ion-select-option>
                  <ion-select-option value="surfaceArea,desc">Plus grandes</ion-select-option>
                </ion-select>
              </div>
            </div>

            <div class="grid-cards">
              @if (loading()) {
                @for (i of [1, 2, 3, 4, 5, 6]; track i) {
                  <div class="skeleton-card" aria-hidden="true"></div>
                }
              } @else {
                @for (property of results(); track property.id) {
                  <app-property-card [property]="property" />
                }
              }
            </div>

            @if (!loading() && results().length === 0) {
              <app-empty-state
                title="Aucune annonce ne correspond"
                message="Élargissez la zone, le budget ou le type de bien."
              >
                <ion-button fill="outline" (click)="applyCriteria({})">Voir toutes les annonces</ion-button>
              </app-empty-state>
            }

            <ion-infinite-scroll [disabled]="last()" (ionInfinite)="loadMore($event)">
              <ion-infinite-scroll-content loadingText="Chargement…" />
            </ion-infinite-scroll>
          </section>
        </div>
      </div>

      <ion-modal trigger="open-filters" [breakpoints]="[0, 0.9]" [initialBreakpoint]="0.9" #filtersModal>
        <ng-template>
          <ion-content class="ion-padding">
            <h2>Filtres</h2>
            <app-search-filters [criteria]="criteria()" (apply)="applyCriteria($event); filtersModal.dismiss()" />
          </ion-content>
        </ng-template>
      </ion-modal>
    </ion-content>
  `,
})
export class SearchPage {
  private readonly api = inject(PropertyApi);
  private readonly seekerApi = inject(SeekerApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notifier = inject(Notifier);
  protected readonly auth = inject(AuthStore);

  protected readonly criteria = signal<SearchCriteria>({});
  protected readonly sort = signal('createdAt,desc');
  protected readonly results = signal<Property[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(true);
  protected readonly last = signal(true);
  private page = 0;

  protected readonly activeCount = computed(() => countActive(this.criteria()));
  protected readonly heading = computed(() => {
    const c = this.criteria();
    const what =
      c.transactionType === 'RENT' ? 'Biens à louer' : c.transactionType === 'SALE' ? 'Biens à vendre' : 'Annonces';
    return c.city ? `${what} à ${c.city}` : what;
  });

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.criteria.set(criteriaFromParams(params));
      this.sort.set(params.get('sort') ?? 'createdAt,desc');
      this.load(true);
    });
  }

  protected applyCriteria(criteria: SearchCriteria): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ...criteriaToParams(criteria), sort: this.sort() === 'createdAt,desc' ? null : this.sort() },
    });
  }

  protected changeSort(sort: string): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: { sort }, queryParamsHandling: 'merge' });
  }

  protected loadMore(event: InfiniteScrollCustomEvent): void {
    this.load(false, () => void event.target.complete());
  }

  protected async saveSearch(): Promise<void> {
    const c = this.criteria();
    const name = await this.notifier.prompt(
      'Créer une alerte',
      'Nom de la recherche, ex. Appartement 2 chambres à Ibanda',
      'Enregistrer',
    );
    if (!name) {
      return;
    }
    this.seekerApi.saveSearch(name, c).subscribe(() => {
      void this.notifier.success('Alerte enregistrée : retrouvez-la dans « Mes alertes ».');
    });
  }

  private load(reset: boolean, done?: () => void): void {
    if (reset) {
      this.page = 0;
      this.loading.set(true);
    }
    this.api.search(this.criteria(), { page: this.page, size: PAGE_SIZE, sort: this.sort() }).subscribe({
      next: (page) => {
        this.results.set(reset ? page.content : [...this.results(), ...page.content]);
        this.total.set(page.totalElements);
        this.last.set(page.last);
        this.page = page.page + 1;
        this.loading.set(false);
        done?.();
      },
      error: () => {
        this.loading.set(false);
        done?.();
      },
    });
  }
}
