import type { ParamMap } from '@angular/router';

import type { CurrencyCode, PropertyType, SearchCriteria, TransactionType } from '../../core/api/models';

const NUMBER_KEYS = ['minPrice', 'maxPrice', 'minBedrooms', 'minSurface', 'maxSurface'] as const;
const TEXT_KEYS = ['keyword', 'province', 'city', 'commune', 'neighborhood'] as const;

/** Lit les critères depuis l'URL (recherches partageables et retour arrière fiable). */
export function criteriaFromParams(params: ParamMap): SearchCriteria {
  const criteria: SearchCriteria = {};
  for (const key of TEXT_KEYS) {
    const value = params.get(key);
    if (value) {
      criteria[key] = value;
    }
  }
  for (const key of NUMBER_KEYS) {
    const value = Number(params.get(key));
    if (params.get(key) && Number.isFinite(value)) {
      criteria[key] = value;
    }
  }
  const transaction = params.get('transactionType');
  if (transaction === 'SALE' || transaction === 'RENT') {
    criteria.transactionType = transaction as TransactionType;
  }
  const type = params.get('propertyType');
  if (type) {
    criteria.propertyType = type as PropertyType;
  }
  const currency = params.get('currency');
  if (currency === 'USD' || currency === 'CDF') {
    criteria.currency = currency as CurrencyCode;
  }
  return criteria;
}

/** Critères → paramètres d'URL (les valeurs vides sont retirées). */
export function criteriaToParams(criteria: SearchCriteria): Record<string, string | number | null> {
  const params: Record<string, string | number | null> = {};
  for (const [key, value] of Object.entries(criteria)) {
    params[key] = value === '' || value === undefined ? null : (value as string | number | null);
  }
  return params;
}

export function countActive(criteria: SearchCriteria): number {
  return Object.values(criteria).filter((v) => v !== null && v !== undefined && v !== '').length;
}
