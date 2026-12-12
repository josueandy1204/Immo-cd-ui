import { convertToParamMap } from '@angular/router';

import { countActive, criteriaFromParams, criteriaToParams } from './search-filters';

describe('critères de recherche ↔ URL', () => {
  it("lit les critères depuis l'URL et ignore les valeurs invalides", () => {
    const criteria = criteriaFromParams(
      convertToParamMap({ city: 'Bukavu', minPrice: '200', maxPrice: 'abc', transactionType: 'RENT', currency: 'EUR' }),
    );
    expect(criteria).toEqual({ city: 'Bukavu', minPrice: 200, transactionType: 'RENT' });
  });

  it("retire les valeurs vides de l'URL", () => {
    expect(criteriaToParams({ city: 'Goma', keyword: '' })).toEqual({ city: 'Goma', keyword: null });
  });

  it('compte les filtres actifs', () => {
    expect(countActive({ city: 'Goma', keyword: null, minBedrooms: 2 })).toBe(2);
  });
});
