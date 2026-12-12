import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import localeFr from '@angular/common/locales/fr';
import { LOCALE_ID, inject, provideAppInitializer } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  PreloadAllModules,
  RouteReuseStrategy,
  provideRouter,
  withComponentInputBinding,
  withPreloading,
} from '@angular/router';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular';

import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import { AuthStore } from './app/core/auth/auth.store';
import { authInterceptor } from './app/core/http/auth.interceptor';
import { errorInterceptor } from './app/core/http/error.interceptor';
import { registerIcons } from './app/core/ui/icons';

registerLocaleData(localeFr);
registerIcons();

bootstrapApplication(AppComponent, {
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    { provide: LOCALE_ID, useValue: 'fr' },
    provideIonicAngular({  }),
    provideRouter(routes, withPreloading(PreloadAllModules), withComponentInputBinding()),
    // Ordre : l'intercepteur d'erreurs voit l'erreur finale, après une éventuelle tentative de renouvellement.
    provideHttpClient(withFetch(), withInterceptors([errorInterceptor, authInterceptor])),
    // Restaure la session avant la première navigation (les gardes connaissent alors l'utilisateur).
    provideAppInitializer(() => inject(AuthStore).init()),
  ],
}).catch((error: unknown) => {
  console.error('Erreur au démarrage de Immo CD', error);
});
