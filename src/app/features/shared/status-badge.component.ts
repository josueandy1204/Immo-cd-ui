import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { PROPERTY_STATUSES, VISIT_STATUSES } from '../../core/api/labels'
import type { PropertyStatus, VisitRequestStatus } from '../../core/api/models';

const TONES: Record<string, string> = {
  PENDING: 'warning',
  PUBLISHED: 'success',
  RESERVED: 'primary',
  SOLD: 'medium',
  RENTED: 'medium',
  REJECTED: 'danger',
  ACCEPTED: 'success',
  DECLINED: 'danger',
  CANCELLED: 'medium',
  COMPLETED: 'primary',
};

/** Pastille de statut : couleur + texte (jamais la couleur seule). */
@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="status-badge" [class]="'tone-' + tone()">{{ text() }}</span>`,
})
export class StatusBadgeComponent {
  readonly status = input.required<PropertyStatus | VisitRequestStatus>();
  readonly kind = input<'property' | 'visit'>('property');

  readonly tone = computed(() => TONES[this.status()] ?? 'medium');
  readonly text = computed(() => {
    const map: Record<string, string> = this.kind() === 'visit' ? VISIT_STATUSES : PROPERTY_STATUSES;
    return map[this.status()] ?? this.status();
  });
}
