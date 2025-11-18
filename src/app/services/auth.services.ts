import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { PoNotificationService } from '@po-ui/ng-components';
import { ProtheusService, UserInfo } from './protheus.services';
import { firstValueFrom } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private userInfo: UserInfo | null = null;

  constructor(
    private router: Router,
    private poNotification: PoNotificationService,
    private protheusService: ProtheusService
  ) {}

  async login(usuario: string, senha: string): Promise<boolean> {
    try {
      if (!usuario || !senha) {
        this.poNotification.error('Preencha usuário e senha');
        return false;
      }

      console.log(`🔐 Tentando login para usuário: ${usuario}`);

      if (this.isInsideProtheus()) {
        console.log('🔄 Login automático (dentro do Protheus)');
        sessionStorage.setItem('usuarioLogado', usuario);
        await this.updateUserInfo();
        this.poNotification.success('Login automático realizado com sucesso!');
        return true;
      }

      const loginResponse = await firstValueFrom(
        this.protheusService.login(usuario, senha)
      );

      sessionStorage.setItem('ERPTOKEN', JSON.stringify(loginResponse));
      sessionStorage.setItem('usuarioLogado', usuario);

      await this.updateUserInfo();

      const modo = this.protheusService.isUsingMock() ? 'desenvolvimento' : 'Protheus';
      this.poNotification.success(`Bem-vindo, ${usuario}! (Modo: ${modo})`);
      
      console.log('✅ Login realizado com sucesso');
      return true;

    } catch (error: any) {
      console.error('❌ Erro no login:', error);
      
      let errorMessage = 'Erro durante o login';
      
      if (error.error && error.error.error_description) {
        errorMessage = error.error.error_description;
      } else if (error.message) {
        errorMessage = error.message;
      } else if (error.status === 0) {
        errorMessage = 'Servidor indisponível. Verifique a conexão.';
      } else if (error.status === 401) {
        errorMessage = 'Usuário ou senha inválidos';
      }
      
      this.poNotification.error(errorMessage);
      
      if (error.status === 0 || error.name === 'HttpErrorResponse' || error.message?.includes('timeout')) {
        return this.fallbackMockLogin(usuario, senha);
      }
      
      return false;
    }
  }

  private async fallbackMockLogin(usuario: string, senha: string): Promise<boolean> {
    try {
      console.log('🔄 Tentando fallback para login mockado...');
      
      sessionStorage.setItem('ERPTOKEN', JSON.stringify({
        access_token: `dev-token-${usuario}-${Date.now()}`,
        refresh_token: `dev-refresh-${usuario}`,
        token_type: 'Bearer',
        expires_in: 3600,
        scope: 'default',
        hasMFA: false
      }));
      sessionStorage.setItem('usuarioLogado', usuario);
      
      this.userInfo = {
        codUsuario: usuario,
        nomeUsuario: `Usuário ${usuario}`,
        codEmpresa: '01',
        nomeEmpresa: 'Ambiente de Desenvolvimento',
        codFilial: '01',
        nomeFilial: 'Filial Local'
      };
      
      this.poNotification.warning('Modo desenvolvimento - usando dados simulados');
      console.log('✅ Login mockado realizado com sucesso');
      return true;
      
    } catch (mockError) {
      console.error('❌ Erro no login mockado:', mockError);
      this.poNotification.error('Falha no login. Tente novamente.');
      return false;
    }
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    const usuario = sessionStorage.getItem('usuarioLogado');
    
    if (!token || !usuario) {
      return false;
    }

    if (this.isTokenExpired()) {
      console.warn('Token expirado');
      this.logout();
      return false;
    }

    return true;
  }

  private isTokenExpired(): boolean {
    const tokenData = sessionStorage.getItem('ERPTOKEN');
    if (!tokenData) return true;

    try {
      const tokenObj = JSON.parse(tokenData);
      
      if (tokenObj.access_token?.includes('mock-token') || tokenObj.access_token?.includes('dev-token')) {
        return false;
      }
      
      if (tokenObj.expires_in) {
        const tokenTimestamp = parseInt(tokenObj.access_token.split('-').pop()) || Date.now();
        const now = Date.now();
        const tokenAge = now - tokenTimestamp;
        const tokenMaxAge = tokenObj.expires_in * 1000;
        
        return tokenAge > tokenMaxAge;
      }
      
      return false;
    } catch {
      return true;
    }
  }

  getUsuarioLogado(): string | null {
    return sessionStorage.getItem('usuarioLogado');
  }

  getUserInfo(): UserInfo | null {
    return this.userInfo;
  }

  getToken(): string | null {
    const tokenData = sessionStorage.getItem('ERPTOKEN');
    if (tokenData) {
      try {
        const tokenObj = JSON.parse(tokenData);
        return tokenObj.access_token || null;
      } catch {
        return null;
      }
    }
    return null;
  }

  getTokenData(): any {
    const tokenData = sessionStorage.getItem('ERPTOKEN');
    if (tokenData) {
      try {
        return JSON.parse(tokenData);
      } catch {
        return null;
      }
    }
    return null;
  }

  logout(): void {
    const usuario = this.getUsuarioLogado();
    
    sessionStorage.removeItem('ERPTOKEN');
    sessionStorage.removeItem('usuarioLogado');
    localStorage.removeItem('authToken');
    this.userInfo = null;
    
    console.log(`👋 Logout realizado para usuário: ${usuario}`);
    this.poNotification.success('Logout realizado com sucesso!');
    this.router.navigate(['/login']);
  }

  isInsideProtheus(): boolean {
    return sessionStorage.getItem('insideProtheus') === '1';
  }

  async updateUserInfo(): Promise<void> {
    try {
      this.userInfo = await firstValueFrom(
        this.protheusService.getUserInfo()
      );
      console.log('✅ Informações do usuário atualizadas:', this.userInfo);
    } catch (error) {
      console.error('❌ Erro ao atualizar informações do usuário:', error);
      this.userInfo = {
        codUsuario: this.getUsuarioLogado() || '000000',
        nomeUsuario: this.getUsuarioLogado() || 'Usuário',
        codEmpresa: '99',
        nomeEmpresa: 'TESTE',
        codFilial: '01',
        nomeFilial: 'MATRIZ'
      };
    }
  }

  async checkProtheusStatus(): Promise<{ connected: boolean; mode: string }> {
    const isMock = this.protheusService.isUsingMock();
    
    if (isMock) {
      return { connected: false, mode: 'development' };
    }
    
    try {
      const token = this.getToken();
      if (token && !token.includes('mock-token') && !token.includes('dev-token')) {
        return { connected: true, mode: 'online' };
      } else {
        return { connected: false, mode: 'offline' };
      }
    } catch {
      return { connected: false, mode: 'offline' };
    }
  }

  async reconnectProtheus(): Promise<boolean> {
    try {
      console.log('🔄 Tentando reconexão com Protheus...');
      
      const token = this.getToken();
      if (!token) {
        console.log('❌ Nenhum token encontrado para reconexão');
        return false;
      }

      const status = await this.checkProtheusStatus();
      
      if (status.connected) {
        this.poNotification.success('Reconectado ao Protheus com sucesso!');
        await this.updateUserInfo();
        return true;
      } else {
        this.poNotification.warning('Não foi possível reconectar ao Protheus');
        return false;
      }
      
    } catch (error) {
      console.error('Erro na reconexão:', error);
      this.poNotification.error('Erro ao tentar reconectar');
      return false;
    }
  }

  isUsingMockData(): boolean {
    return this.protheusService.isUsingMock();
  }

  clearAuth(): void {
    sessionStorage.clear();
    localStorage.removeItem('authToken');
    this.userInfo = null;
    console.log('🧹 Autenticação limpa');
  }
}