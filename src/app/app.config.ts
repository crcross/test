import {
  ApplicationConfig,
  provideZoneChangeDetection,
  isDevMode,
} from '@angular/core';
import {
  provideRouter,
  withDebugTracing,
  withViewTransitions,
} from '@angular/router';
import { Configuration } from './api';
import { environment } from './environments/environment';

import { routes } from './app.routes';
import {
  provideClientHydration,
  withEventReplay,
} from '@angular/platform-browser';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import {
  provideHttpClient,
  withFetch,
  withInterceptors,
} from '@angular/common/http';
import { provideServiceWorker } from '@angular/service-worker';
import { LIB_CONFIG } from 'standards-components';

export const appConfig: ApplicationConfig = {
  providers: [
    {
      provide: LIB_CONFIG,
      useValue: environment,
    },
    provideZoneChangeDetection({ eventCoalescing: true }),

    provideRouter(routes, withViewTransitions(), withDebugTracing()),
    provideClientHydration(withEventReplay()),
    provideAnimationsAsync(),
    provideHttpClient(
      withFetch(),
      withInterceptors([
        (req, next) => {
          const modified = req.clone({
            withCredentials: true,
          });
          if (['POST', 'PUT', 'DELETE'].includes(req.method)) {
            const csrfToken = sessionStorage.getItem('csrfToken');
            if (csrfToken) {
              const csrfModified = modified.clone({
                setHeaders: {
                  'X-CSRF-TOKEN': csrfToken,
                },
              });
              return next(csrfModified);
            }
          }
          return next(modified);
        },
      ]),
    ),
    {
      provide: Configuration,
      useValue: new Configuration({
        basePath: environment.api,
        withCredentials: true,
      }),
    },
    provideServiceWorker('ngsw-worker.js', {
      enabled: true, //!isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
