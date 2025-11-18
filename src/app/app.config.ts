import { ApplicationConfig, importProvidersFrom } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { routes } from './app.routes';
// REMOVA esta linha se não tem o authInterceptor criado:
// import { authInterceptor } from './guards/auth.interceptor';

// Importe o ProtheusLibCoreModule
import { ProtheusLibCoreModule } from '@totvs/protheus-lib-core';
import { FormsModule } from '@angular/forms';
import { PoModule } from '@po-ui/ng-components';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    
    // Configura o HttpClient - REMOVA withInterceptors se não tem o interceptor
    provideHttpClient(),
    // Se tiver o interceptor criado, use:
    // provideHttpClient(withInterceptors([authInterceptor])),

    // Provedor do Lib Core
    importProvidersFrom(
      ProtheusLibCoreModule,
      FormsModule,
      PoModule
    )
  ]
};