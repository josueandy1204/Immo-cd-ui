import { ChangeDetectionStrategy, Component, effect, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { IonButton, IonInput, IonSelect, IonSelectOption } from '@ionic/angular';

import { PROPERTY_TYPES } from '../../core/api/labels';
import type { CurrencyCode, PropertyType, SearchCriteria, TransactionType } from '../../core/api/models';

/** Formulaire de filtres, utilisé dans le panneau latéral (ordinateur) et dans la feuille modale (mobile). */
@Component({
  selector: 'app-search-filters',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, IonInput, IonSelect, IonSelectOption, IonButton],
  template: `
    <form class="filters" [formGroup]="form" (ngSubmit)="submit()">
      <ion-input
        formControlName="keyword"
        label="Mot-clé"
        labelPlacement="stacked"
        fill="outline"
        placeholder="ex. jardin, piscine"
      />
      <ion-select
        formControlName="transactionType"
        label="Transaction"
        labelPlacement="stacked"
        fill="outline"
        interface="popover"
      >
        <ion-select-option [value]="null">Toutes</ion-select-option>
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
        <ion-select-option [value]="null">Tous</ion-select-option>
        @for (type of types; track type[0]) {
          <ion-select-option [value]="type[0]">{{ type[1] }}</ion-select-option>
        }
      </ion-select>
      <ion-input
        formControlName="city"
        label="Ville"
        labelPlacement="stacked"
        fill="outline"
        placeholder="ex. Kinshasa"
      />
      <ion-input
        formControlName="neighborhood"
        label="Quartier"
        labelPlacement="stacked"
        fill="outline"
        placeholder="ex. Gombe"
      />
      <div class="two">
        <ion-input
          formControlName="minPrice"
          type="number"
          inputmode="numeric"
          min="0"
          label="Prix min."
          labelPlacement="stacked"
          fill="outline"
        />
        <ion-input
          formControlName="maxPrice"
          type="number"
          inputmode="numeric"
          min="0"
          label="Prix max."
          labelPlacement="stacked"
          fill="outline"
        />
      </div>
      <div class="two">
        <ion-select
          formControlName="currency"
          label="Devise"
          labelPlacement="stacked"
          fill="outline"
          interface="popover"
        >
          <ion-select-option [value]="null">Toutes</ion-select-option>
          <ion-select-option value="USD">USD</ion-select-option>
          <ion-select-option value="CDF">CDF</ion-select-option>
        </ion-select>
        <ion-select
          formControlName="minBedrooms"
          label="Chambres"
          labelPlacement="stacked"
          fill="outline"
          interface="popover"
        >
          <ion-select-option [value]="null">Peu importe</ion-select-option>
          @for (n of [1, 2, 3, 4, 5]; track n) {
            <ion-select-option [value]="n">{{ n }} et +</ion-select-option>
          }
        </ion-select>
      </div>
      <ion-button type="submit" expand="block">Afficher les résultats</ion-button>
      <ion-button type="button" fill="clear" expand="block" (click)="reset()">Effacer les filtres</ion-button>
    </form>
  `,
})
export class SearchFiltersComponent {
  readonly criteria = input<SearchCriteria>({});
  readonly apply = output<SearchCriteria>();

  protected readonly types = Object.entries(PROPERTY_TYPES) as [PropertyType, string][];
  protected readonly form = new FormGroup({
    keyword: new FormControl<string | null>(null),
    transactionType: new FormControl<TransactionType | null>(null),
    propertyType: new FormControl<PropertyType | null>(null),
    city: new FormControl<string | null>(null),
    neighborhood: new FormControl<string | null>(null),
    minPrice: new FormControl<number | null>(null),
    maxPrice: new FormControl<number | null>(null),
    currency: new FormControl<CurrencyCode | null>(null),
    minBedrooms: new FormControl<number | null>(null),
  });

  constructor() {
    // L'URL est la source de vérité : le formulaire suit les critères reçus.
    effect(() => {
      const c = this.criteria();
      this.form.reset({
        keyword: c.keyword ?? null,
        transactionType: c.transactionType ?? null,
        propertyType: c.propertyType ?? null,
        city: c.city ?? null,
        neighborhood: c.neighborhood ?? null,
        minPrice: c.minPrice ?? null,
        maxPrice: c.maxPrice ?? null,
        currency: c.currency ?? null,
        minBedrooms: c.minBedrooms ?? null,
      });
    });
  }

  protected submit(): void {
    const v = this.form.getRawValue();
    const num = (x: number | string | null) => (x === null || x === '' ? null : Number(x));
    this.apply.emit({
      keyword: v.keyword?.trim() || null,
      transactionType: v.transactionType,
      propertyType: v.propertyType,
      city: v.city?.trim() || null,
      neighborhood: v.neighborhood?.trim() || null,
      minPrice: num(v.minPrice),
      maxPrice: num(v.maxPrice),
      currency: v.currency,
      minBedrooms: v.minBedrooms,
    });
  }

  protected reset(): void {
    this.form.reset();
    this.apply.emit({});
  }
}
