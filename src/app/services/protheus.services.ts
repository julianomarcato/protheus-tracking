import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, throwError, of, timeout } from 'rxjs';
import { catchError, map, delay } from 'rxjs/operators';
import { PoNotificationService } from '@po-ui/ng-components';

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  scope: string;
  token_type: string;
  expires_in: number;
  hasMFA: boolean;
}

export interface UserInfo {
  codUsuario: string;
  nomeUsuario: string;
  codEmpresa: string;
  nomeEmpresa: string;
  codFilial: string;
  nomeFilial: string;
}

@Injectable({
  providedIn: 'root'
})
export class ProtheusService {

  // URLs CORRETAS baseadas no seu Postman
  private readonly TOKEN_URL = '/api/oauth2/v1/token';
  private readonly USER_INFO_URL = '/api/portal/v1/userinfo'; // Ajuste se necessário
  
  private useMock = false;

  constructor(
    private http: HttpClient,
    private poNotification: PoNotificationService
  ) {
  }

  public initializeConnectionTest(): void { this.testConnection(); }

  /**
   * Testa a conexão com o Protheus
   */
  private testConnection() {
    this.http.get('http://127.0.0.1:10003/rest', { 
      responseType: 'text' 
    })
    .pipe(
      timeout(5000),
      catchError(error => {
        console.warn('⚠️ Protheus offline. Usando modo desenvolvimento.', error);
        this.useMock = true;
        this.poNotification.warning('Modo desenvolvimento - Protheus offline');
        return of(null);
      })
    )
    .subscribe({
      next: (response) => {
        if (response !== null) {
          console.log('✅ Protheus está online!');
          this.useMock = false;
          this.poNotification.success('Conectado ao Protheus');
        }
      }
    });
  }

  /**
   * Autentica o usuário no Protheus
   */
  login(usuario: string, senha: string): Observable<LoginResponse> {
    // Se estiver em modo mock
    if (this.useMock) {
      return this.mockLogin(usuario, senha);
    }

    // AUTENTICAÇÃO REAL NO PROTHEUS - COM PARÂMETROS CORRETOS
    const body = new HttpParams()
      .set('grant_type', 'password')
      .set('username', usuario)
      .set('password', senha);
      // Note: não precisa do 'scope' baseado no seu Postman

    const headers = new HttpHeaders({
      'Content-Type': 'application/x-www-form-urlencoded'
      // Note: não precisa de Authorization header básico pelo que você mostrou
    });

    console.log('🔐 Tentando autenticação real no Protheus...', {
      usuario: usuario,
      url: this.TOKEN_URL
    });
    
    return this.http.post<LoginResponse>(this.TOKEN_URL, body.toString(), { 
      headers
    }).pipe(
      timeout(15000),
      map(response => {
        console.log('✅ Autenticação REAL bem-sucedida no Protheus!', response);
        this.poNotification.success('Autenticação realizada no Protheus!');
        return response;
      }),
      catchError(error => {
        console.error('❌ Erro na autenticação real:', error);
        
        let errorMessage = 'Erro na autenticação';
        
        if (error.status === 401) {
          errorMessage = 'Usuário ou senha inválidos';
        } else if (error.status === 400) {
          errorMessage = 'Requisição inválida';
        } else if (error.status === 0) {
          errorMessage = 'Servidor indisponível';
        }
        
        this.poNotification.error(errorMessage);
        
        // Fallback para mock apenas se for erro de servidor
        if (error.status === 0 || error.status >= 500) {
          console.log('🔄 Fallback para autenticação mockada');
          return this.mockLogin(usuario, senha);
        }
        
        return throwError(() => error);
      })
    );
  }

  /**
   * Obtém informações do usuário logado
   */
  getUserInfo(token: string): Observable<UserInfo> {
    if (this.useMock || token.includes('mock-token')) {
      return this.mockGetUserInfo(token);
    }

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    });

    console.log('📋 Obtendo informações do usuário do Protheus...');

    return this.http.get<any>(this.USER_INFO_URL, { headers }).pipe(
      timeout(10000),
      map(response => {
        console.log('✅ Informações do usuário obtidas com sucesso do Protheus', response);
        return {
          codUsuario: response.userCode || response.codUsuario || '000000',
          nomeUsuario: response.userName || response.nomeUsuario || 'Usuário Protheus',
          codEmpresa: response.companyCode || response.codEmpresa || '99',
          nomeEmpresa: response.companyName || response.nomeEmpresa || 'TESTE',
          codFilial: response.branchCode || response.codFilial || '01',
          nomeFilial: response.branchName || response.nomeFilial || 'MATRIZ'
        };
      }),
      catchError(error => {
        console.error('Erro ao obter informações do usuário:', error);
        // Em caso de erro, usa dados mockados mas mantém o token real
        return this.mockGetUserInfo(token);
      })
    );
  }

  /**
   * Autenticação mockada para desenvolvimento
   */
  private mockLogin(usuario: string, senha: string): Observable<LoginResponse> {
    console.log('🔧 Usando autenticação mockada');
    
    if (!usuario || !senha) {
      this.poNotification.error('Usuário e senha são obrigatórios');
      return throwError(() => new Error('Usuário e senha são obrigatórios'));
    }

    return of({
      access_token: `mock-token-${usuario}-${Date.now()}`,
      refresh_token: `mock-refresh-${usuario}`,
      scope: 'default',
      token_type: 'Bearer',
      expires_in: 3600,
      hasMFA: false
    }).pipe(
      delay(1000),
      map(response => {
        console.log('✅ Autenticação mockada bem-sucedida');
        this.poNotification.warning('Modo desenvolvimento - dados simulados');
        return response;
      }),
      catchError(error => {
        this.poNotification.error('Erro na autenticação mockada');
        return throwError(() => error);
      })
    );
  }

  private mockGetUserInfo(token: string): Observable<UserInfo> {
    console.log('🔧 Obtendo informações mockadas do usuário');
    return of({
      codUsuario: '000001',
      nomeUsuario: 'Administrador',
      codEmpresa: '99',
      nomeEmpresa: 'TESTE',
      codFilial: '01',
      nomeFilial: 'MATRIZ'
    }).pipe(delay(500));
  }

  /**
   * Verifica se está usando dados mockados
   */
  isUsingMock(): boolean {
    return this.useMock;
  }

  /**
   * Tenta reconectar com o Protheus
   */
  reconnect(): Observable<boolean> {
    console.log('🔄 Tentando reconectar com Protheus...');
    return this.http.get('http://127.0.0.1:10003/rest', { 
      responseType: 'text' 
    })
    .pipe(
      timeout(5000),
      map(() => {
        console.log('✅ Reconexão bem-sucedida com Protheus');
        this.useMock = false;
        this.poNotification.success('Conectado ao Protheus');
        return true;
      }),
      catchError((error) => {
        console.warn('❌ Falha na reconexão com Protheus', error);
        this.useMock = true;
        return of(false);
      })
    );
  }
}