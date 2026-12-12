import type { Property, PropertyStatus, Role } from './models';

/**
 * Actions de statut proposées à l'annonceur, miroir des règles du backend (PropertyService.TRANSITIONS).
 * L'API reste l'autorité : si elle refuse, l'erreur INVALID_STATUS_TRANSITION est affichée.
 * Évolution prévue : lire `allowedTransitions` dans la réponse de l'API, comme pour les visites.
 */
export function ownerStatusActions(property: Property, role: Role | null): PropertyStatus[] {
  const admin = role === 'ADMIN';
  const closing: PropertyStatus = property.transactionType === 'SALE' ? 'SOLD' : 'RENTED';
  switch (property.status) {
    case 'PENDING':
      return admin ? ['PUBLISHED', 'REJECTED'] : [];
    case 'PUBLISHED':
      return admin ? ['RESERVED', closing, 'REJECTED'] : ['RESERVED', closing];
    case 'RESERVED':
      return ['PUBLISHED', closing];
    case 'REJECTED':
      return ['PENDING'];
    default:
      return [];
  }
}

export const STATUS_ACTION_LABELS: Record<PropertyStatus, string> = {
  PENDING: 'Soumettre à nouveau',
  PUBLISHED: 'Remettre en ligne',
  RESERVED: 'Marquer comme réservée',
  SOLD: 'Marquer comme vendue',
  RENTED: 'Marquer comme louée',
  REJECTED: 'Rejeter',
};
