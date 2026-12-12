import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { IonIcon, IonSpinner } from '@ionic/angular';

import { fileUrl } from '../../core/api/api-url';
import type { Photo, Property } from '../../core/api/models';
import { PropertyApi } from '../../core/api/property-api.service';
import { Notifier } from '../../core/ui/notifier.service';

const MAX_PHOTOS = 10;
const MAX_BYTES = 8 * 1024 * 1024;
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];

/** Gestion des photos d'une annonce : ajout multiple, suppression, ordre (la première est la couverture). */
@Component({
  selector: 'app-photo-manager',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonIcon, IonSpinner],
  template: `
    <div class="photo-grid">
      @for (photo of photos(); track photo.id; let i = $index; let first = $first; let last = $last) {
        <figure class="photo-tile" style="margin: 0">
          <img [src]="url(photo.thumbnailUrl)" [alt]="'Photo ' + (i + 1)" />
          @if (first) {
            <span class="cover">Couverture</span>
          }
          <div class="tools">
            <button
              type="button"
              [disabled]="first || busy()"
              (click)="move(i, -1)"
              [attr.aria-label]="'Avancer la photo ' + (i + 1)"
            >
              <ion-icon name="arrow-back-outline" aria-hidden="true" />
            </button>
            <button
              type="button"
              [disabled]="last || busy()"
              (click)="move(i, 1)"
              [attr.aria-label]="'Reculer la photo ' + (i + 1)"
            >
              <ion-icon name="arrow-forward-outline" aria-hidden="true" />
            </button>
            <button
              type="button"
              [disabled]="busy()"
              (click)="remove(photo)"
              [attr.aria-label]="'Supprimer la photo ' + (i + 1)"
            >
              <ion-icon name="trash-outline" aria-hidden="true" />
            </button>
          </div>
        </figure>
      }
    </div>

    @if (remaining() > 0) {
      <label class="dropzone" style="margin-top: 12px">
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          hidden
          [disabled]="busy()"
          (change)="upload($event)"
        />
        @if (busy()) {
          <ion-spinner aria-label="Envoi en cours" />
          <div>Envoi et optimisation des photos…</div>
        } @else {
          <ion-icon name="camera-outline" aria-hidden="true" />
          <div><b>Ajouter des photos</b></div>
          <div style="font-size: 0.85rem">
            JPEG, PNG ou WebP, 8 Mo max. chacune · encore {{ remaining() }} possible{{ remaining() > 1 ? 's' : '' }}
          </div>
        }
      </label>
    } @else {
      <p class="muted">Limite de {{ max }} photos atteinte : supprimez-en une pour en ajouter.</p>
    }
  `,
})
export class PhotoManagerComponent {
  readonly property = input.required<Property>();
  readonly changed = output<Property>();

  private readonly api = inject(PropertyApi);
  private readonly notifier = inject(Notifier);

  protected readonly max = MAX_PHOTOS;
  protected readonly busy = signal(false);
  protected readonly photos = computed<Photo[]>(() => this.property().photoDetails);
  protected readonly remaining = computed(() => MAX_PHOTOS - this.photos().length);

  protected url(path: string): string {
    return fileUrl(path) ?? '';
  }

  protected upload(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const files = Array.from(inputEl.files ?? []);
    inputEl.value = '';
    if (!files.length) {
      return;
    }
    // Contrôles locaux : évitent d'envoyer 8 Mo pour rien sur une connexion lente.
    const rejected = files.filter((f) => !ACCEPTED.includes(f.type) || f.size > MAX_BYTES);
    if (rejected.length) {
      void this.notifier.error(`${rejected.length} fichier(s) refusé(s) : JPEG, PNG ou WebP de 8 Mo maximum.`);
    }
    const accepted = files.filter((f) => !rejected.includes(f)).slice(0, this.remaining());
    if (!accepted.length) {
      return;
    }
    this.busy.set(true);
    this.api.addPhotos(this.property().id, accepted).subscribe({
      next: (p) => {
        this.busy.set(false);
        this.changed.emit(p);
        void this.notifier.success(`${accepted.length} photo(s) ajoutée(s).`);
      },
      error: () => this.busy.set(false),
    });
  }

  protected move(index: number, delta: number): void {
    const ids = this.photos().map((p) => p.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(index + delta, 0, moved);
    this.busy.set(true);
    this.api.reorderPhotos(this.property().id, ids).subscribe({
      next: (p) => {
        this.busy.set(false);
        this.changed.emit(p);
      },
      error: () => this.busy.set(false),
    });
  }

  protected async remove(photo: Photo): Promise<void> {
    const ok = await this.notifier.confirm(
      'Supprimer cette photo ?',
      "Elle sera retirée de l'annonce.",
      'Supprimer',
      true,
    );
    if (!ok) {
      return;
    }
    this.busy.set(true);
    this.api.deletePhoto(this.property().id, photo.id).subscribe({
      next: (p) => {
        this.busy.set(false);
        this.changed.emit(p);
      },
      error: () => this.busy.set(false),
    });
  }
}
