import { HttpHandlerFn, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.services';

/**
 * Interceptor funcional (HttpInterceptorFn)
 */
export const authInterceptor: HttpInterceptorFn = (
  req: HttpRequest<any>, 
  next: HttpHandlerFn
) => {

  const authService = inject(AuthService);
  const authToken = authService.getToken();

  // --- INÍCIO DA CORREÇÃO ---
  // Se for uma chamada de auth (token) OU a chamada de teste (healthcheck),
  // NÃO intercepte, apenas deixe passar.
  if (
    req.url.includes('/api/oauth2/v1/token') || // A chamada de login
    req.url.includes('http://127.0.0.1:10003/rest') // A chamada de testConnection
  ) {
    return next(req);
  }
  // --- FIM DA CORREÇÃO ---

  // Se o token existir, clone a requisição e adicione o Header
  if (authToken) {
    const authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${authToken}`
      }
    });
    return next(authReq);
  }

  // Se não tiver token, apenas continue
  return next(req);
};