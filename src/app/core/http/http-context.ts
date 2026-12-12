import { HttpContextToken } from '@angular/common/http';

/** true : l'intercepteur d'erreurs n'affiche pas de toast (l'écran gère l'erreur lui-même). */
export const SILENT = new HttpContextToken<boolean>(() => false);
