import { ApplicationConfig, importProvidersFrom } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { routes } from './app.routes';
import { authInterceptor } from './auth/auth.interceptor'; // <-- 1. Importe a FUNÇÃO

// Importe o ProtheusLibCoreModule
import { ProtheusLibCoreModule } from '@totvs/protheus-lib-core';
import { FormsModule } from '@angular/forms'; // <-- Importante para o login
import { PoModule } from '@po-ui/ng-components'; // <-- Importa módulos PO

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    
    // Configura o HttpClient para USAR o interceptor
    provideHttpClient(
      withInterceptors([authInterceptor]) // <-- 2. Passe a FUNÇÃO
    ),

    // Provedor do Lib Core (SEM .forRoot)
    importProvidersFrom(
      ProtheusLibCoreModule, // <-- 3. CORRIGIDO
      FormsModule, // Adiciona o FormsModule para o ngModel do login
      PoModule // Adiciona os módulos PO UI
    )
  ]
};