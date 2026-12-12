import type { PropertyStatus, PropertyType, Role, TransactionType, VisitRequestStatus } from './models';

/** Libellés français des énumérations de l'API. Une valeur inconnue (API plus récente) s'affiche telle quelle. */
export const PROPERTY_TYPES: Record<PropertyType, string> = {
  MAISON: 'Maison',
  TERRAIN: 'Terrain',
  BUREAU: 'Bureau',
  BOUTIQUE: 'Boutique',
  ENTREPOT: 'Entrepôt',
  IMMEUBLE: 'Immeuble',
};

export const TRANSACTIONS: Record<TransactionType, string> = { SALE: 'Vente', RENT: 'Location' };

export const PROPERTY_STATUSES: Record<PropertyStatus, string> = {
  PENDING: 'En attente',
  PUBLISHED: 'Publiée',
  RESERVED: 'Réservée',
  SOLD: 'Vendue',
  RENTED: 'Louée',
  REJECTED: 'Rejetée',
};

export const VISIT_STATUSES: Record<VisitRequestStatus, string> = {
  PENDING: 'En attente',
  ACCEPTED: 'Acceptée',
  DECLINED: 'Refusée',
  CANCELLED: 'Annulée',
  COMPLETED: 'Effectuée',
};

export const ROLES: Record<Role, string> = {
  ADMIN: 'Administrateur',
  AGENCY_OWNER: 'Agence',
  AGENT: 'Agent',
  PROPERTY_OWNER: 'Propriétaire',
  BUYER: 'Acheteur',
  TENANT: 'Locataire',
};

export function label<K extends string>(map: Record<K, string>, value: K | null | undefined): string {
  if (value == null) {
    return '';
  }
  return map[value] ?? String(value);
}

export const PUBLISHER_ROLES: Role[] = ['ADMIN', 'AGENCY_OWNER', 'AGENT', 'PROPERTY_OWNER'];
export const SEEKER_ROLES: Role[] = ['BUYER', 'TENANT'];
