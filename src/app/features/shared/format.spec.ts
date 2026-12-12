import { formatPrice, formatRelative, parseLocal, toLocalDateTime } from './format';

describe('format', () => {
  it('affiche un loyer mensuel et un prix de vente', () => {
    expect(formatPrice(450, 'USD', 'RENT')).toBe('450 USD / mois');
    expect(formatPrice(185000, 'USD', 'SALE').replace(/\s/g, ' ')).toBe('185 000 USD');
  });

  it("lit une LocalDateTime de l'API comme une heure locale", () => {
    const date = parseLocal('2026-12-05T10:30:00')!;
    expect(date.getHours()).toBe(10);
    expect(date.getMinutes()).toBe(30);
  });

  it("produit une LocalDateTime sans fuseau pour l'API", () => {
    expect(toLocalDateTime(new Date(2026, 11, 5, 9, 5))).toBe('2026-12-05T09:05:00');
  });

  it('formate une durée relative', () => {
    const twoHoursAgo = toLocalDateTime(new Date(Date.now() - 2 * 3600 * 1000));
    expect(formatRelative(twoHoursAgo)).toBe('il y a 2 h');
  });
});
