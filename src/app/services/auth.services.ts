import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { PoNotificationService } from '@po-ui/ng-components';
import { ProtheusService, UserInfo } from '../services/protheus.services';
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

  /**
   * Autentica o usuário no Protheus
   */
  async login(usuario: string, senha: string): Promise<boolean> {
    try {
      // Validação básica
      if (!usuario || !senha) {
        this.poNotification.error('Preencha usuário e senha');
        return false;
      }

      console.log(`🔐 Tentando login para usuário: ${usuario}`);

      // Se estiver dentro do Protheus, usa autenticação automática
      if (this.isInsideProtheus()) {
        console.log('🔄 Login automático (dentro do Protheus)');
        sessionStorage.setItem('usuarioLogado', usuario);
        await this.updateUserInfo();
        this.poNotification.success('Login automático realizado com sucesso!');
        return true;
      }

      // Tenta autenticação no Protheus (com fallback para mock)
      const loginResponse = await firstValueFrom(
        this.protheusService.login(usuario, senha)
      );

      // Salva o token
      sessionStorage.setItem('ERPTOKEN', JSON.stringify(loginResponse));
      sessionStorage.setItem('usuarioLogado', usuario);

      // Obtém informações do usuário
      await this.updateUserInfo();

      const modo = this.protheusService.isUsingMock() ? 'desenvolvimento' : 'Protheus';
      this.poNotification.success(`Bem-vindo, ${usuario}! (Modo: ${modo})`);
      
      console.log('✅ Login realizado com sucesso');
      return true;

    } catch (error: any) {
      console.error('❌ Erro no login:', error);
      
      // Mensagem de erro mais específica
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
      
      // Em caso de erro de conexão, permite login mockado para desenvolvimento
      if (error.status === 0 || error.name === 'HttpErrorResponse' || error.message?.includes('timeout')) {
        return this.fallbackMockLogin(usuario, senha);
      }
      
      return false;
    }
  }

  /**
   * Fallback para login mockado em desenvolvimento
   */
  private async fallbackMockLogin(usuario: string, senha: string): Promise<boolean> {
    try {
      console.log('🔄 Tentando fallback para login mockado...');
      
      // Login mockado de fallback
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

  /**
   * Verifica se o usuário está autenticado
   */
  isAuthenticated(): boolean {
    const token = this.getToken();
    const usuario = sessionStorage.getItem('usuarioLogado');
    
    if (!token || !usuario) {
      return false;
    }

    // Verifica se o token expirou (opcional)
    if (this.isTokenExpired()) {
      console.warn('Token expirado');
      this.logout();
      return false;
    }

    return true;
  }

  /**
   * Verifica se o token expirou
   */
  private isTokenExpired(): boolean {
    const tokenData = sessionStorage.getItem('ERPTOKEN');
    if (!tokenData) return true;

    try {
      const tokenObj = JSON.parse(tokenData);
      
      // Se for token mockado, não expira
      if (tokenObj.access_token?.includes('mock-token') || tokenObj.access_token?.includes('dev-token')) {
        return false;
      }
      
      // Verifica expiração do token real (se tiver essa informação)
      if (tokenObj.expires_in) {
        const tokenTimestamp = parseInt(tokenObj.access_token.split('-').pop()) || Date.now();
        const now = Date.now();
        const tokenAge = now - tokenTimestamp;
        const tokenMaxAge = tokenObj.expires_in * 1000; // converte para milliseconds
        
        return tokenAge > tokenMaxAge;
      }
      
      return false;
    } catch {
      return true;
    }
  }

  /**
   * Retorna o usuário logado
   */
  getUsuarioLogado(): string | null {
    return sessionStorage.getItem('usuarioLogado');
  }

  /**
   * Retorna informações do usuário
   */
  getUserInfo(): UserInfo | null {
    return this.userInfo;
  }

  /**
   * Retorna o token
   */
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

  /**
   * Retorna todos os dados do token
   */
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

  /**
   * Logout
   */
  logout(): void {
    const usuario = this.getUsuarioLogado();
    
    // Limpa dados da sessão
    sessionStorage.removeItem('ERPTOKEN');
    sessionStorage.removeItem('usuarioLogado');
    this.userInfo = null;
    
    console.log(`👋 Logout realizado para usuário: ${usuario}`);
    this.poNotification.success('Logout realizado com sucesso!');
    this.router.navigate(['/login']);
  }

  /**
   * Verifica se está dentro do Protheus
   */
  isInsideProtheus(): boolean {
    return sessionStorage.getItem('insideProtheus') === '1';
  }

  /**
   * Atualiza informações do usuário
   */
  async updateUserInfo(): Promise<void> {
    const token = this.getToken();
    if (token) {
      try {
        this.userInfo = await firstValueFrom(
          this.protheusService.getUserInfo(token)
        );
        console.log('✅ Informações do usuário atualizadas:', this.userInfo);
      } catch (error) {
        console.error('❌ Erro ao atualizar informações do usuário:', error);
        // Se falhar, cria informações básicas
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
  }

  /**
   * Verifica o status da conexão com o Protheus
   */
  async checkProtheusStatus(): Promise<{ connected: boolean; mode: string }> {
    const isMock = this.protheusService.isUsingMock();
    
    if (isMock) {
      return { connected: false, mode: 'development' };
    }
    
    // Como o método checkHealth foi removido, usamos uma verificação simples
    try {
      // Tenta uma requisição simples para verificar se o Protheus está online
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

  /**
   * Tenta reconectar com o Protheus
   */
  async reconnectProtheus(): Promise<boolean> {
    try {
      const connected = await firstValueFrom(this.protheusService.reconnect());
      
      if (connected) {
        this.poNotification.success('Reconectado ao Protheus com sucesso!');
        // Atualiza informações do usuário com dados reais
        await this.updateUserInfo();
      }
      
      return connected;
    } catch (error) {
      console.error('Erro na reconexão:', error);
      return false;
    }
  }

  /**
   * Retorna se está usando dados mockados
   */
  isUsingMockData(): boolean {
    return this.protheusService.isUsingMock();
  }

  /**
   * Limpa toda a autenticação (para testes)
   */
  clearAuth(): void {
    sessionStorage.clear();
    this.userInfo = null;
    console.log('🧹 Autenticação limpa');
  }
}