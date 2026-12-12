import { Injectable, inject } from '@angular/core';
import { type Observable, EMPTY, from, switchMap } from 'rxjs';

import type { Property } from '../../core/api/models';
import { PropertyApi } from '../../core/api/property-api.service';
import { Notifier } from '../../core/ui/notifier.service';

/** Valider / rejeter une annonce : partagé par le tableau de bord et la file de modération. */
@Injectable({ providedIn: 'root' })
export class ModerationActions {
  private readonly api = inject(PropertyApi);
  private readonly notifier = inject(Notifier);

  approve(p: Property): Observable<Property> {
    return this.api.changeStatus(p.id, { status: 'PUBLISHED' });
  }

  /** Demande le motif (obligatoire côté API) puis rejette ; ne fait rien si l'administrateur annule. */
  reject(p: Property): Observable<Property> {
    return from(
      this.notifier.prompt("Rejeter l'annonce", "Motif communiqué à l'annonceur, ex. Photos insuffisantes", 'Rejeter'),
    ).pipe(switchMap((reason) => (reason ? this.api.changeStatus(p.id, { status: 'REJECTED', reason }) : EMPTY)));
  }
}
