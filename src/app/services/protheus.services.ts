import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map, tap, delay } from 'rxjs/operators';
import { PoNotificationService } from '@po-ui/ng-components';

export interface LoginResponse {
  access_token?: string;
  token?: string;
  refresh_token?: string;
  scope?: string;
  token_type?: string;
  expires_in?: number;
  success?: boolean;
  message?: string;
}

export interface UserInfo {
  codUsuario: string;
  nomeUsuario: string;
  codEmpresa: string;
  nomeEmpresa: string;
  codFilial: string;
  nomeFilial: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productCode: string;
  productName: string;
  quantity: number;
  value: number;
  deliveryDate: string;
  status: string;
  customer?: string;
  date?: string;
}

export interface StatusItem {
  label: string;
  description: string;
  status: 'done' | 'pending' | 'error';
  date?: string;
  time?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ProtheusService {
  private authToken: string = '';
  private useMock: boolean = true;
  private apiBaseUrl: string = 'http://127.0.0.1:10003/rest';

  constructor(
    private http: HttpClient,
    private poNotification: PoNotificationService
  ) {
    this.loadToken();
    this.loadAppConfig();
  }

  private loadAppConfig() {
    this.http.get<any>('/assets/data/appConfig.json').subscribe({
      next: (config) => {
        if (config.api_baseUrl) {
          this.apiBaseUrl = config.api_baseUrl;
          console.log('✅ Configuração carregada:', this.apiBaseUrl);
        }
      },
      error: (error) => {
        console.warn('❌ Erro ao carregar appConfig.json, usando URL padrão');
      }
    });
  }

  private loadToken() {
    const savedToken = localStorage.getItem('authToken');
    this.authToken = savedToken || '';
    
    // CORREÇÃO: Atualize useMock baseado na presença do token
    this.useMock = !this.authToken; // Se não tem token, usa mock
    
    console.log('🔄 loadToken executado:', {
      token: this.authToken ? `Presente (${this.authToken.substring(0, 20)}...)` : 'Ausente',
      useMock: this.useMock
    });
  }

  private saveToken(token: string) {
  this.authToken = token;
  localStorage.setItem('authToken', token);
  this.useMock = false; // ← Garanta que isso seja false
  
  console.log('💾 Token salvo. Status atual:', {
    tokenLength: this.authToken.length,
    useMock: this.useMock,
    localStorageToken: localStorage.getItem('authToken') ? 'Presente' : 'Ausente'
  });
}

// Adicione este método público para debug
debugServiceStatus() {
  console.log('🔍 DEBUG COMPLETO do ProtheusService:', {
    authToken: this.authToken ? `Presente (${this.authToken.substring(0, 20)}...)` : 'Ausente',
    useMock: this.useMock,
    localStorageToken: localStorage.getItem('authToken') ? 'Presente' : 'Ausente',
    localStorageTokenLength: localStorage.getItem('authToken')?.length,
    apiBaseUrl: this.apiBaseUrl
  });
}  



private clearToken() {
    this.authToken = '';
    localStorage.removeItem('authToken');
    this.useMock = true;
    console.log('🗑️ Token removido');
  }

  login(usuario: string, senha: string): Observable<any> {
    console.log('🔐 Autenticando no Protheus OAuth2...', { usuario });

    const tokenUrl = `${this.apiBaseUrl}/api/oauth2/v1/token`;
    const params = new HttpParams()
      .set('grant_type', 'password')
      .set('username', usuario)
      .set('password', senha);

    const headers = new HttpHeaders({
      'Content-Type': 'application/x-www-form-urlencoded'
    });

    console.log('📤 Request:', {
      url: tokenUrl,
      params: { grant_type: 'password', username: usuario, password: '***' }
    });

    return this.http.post<LoginResponse>(tokenUrl, params.toString(), { headers }).pipe(
      tap(response => {
        console.log('✅ Resposta da autenticação:', response);
        
        const token = response.access_token || response.token;
        if (token) {
          this.saveToken(token);
          this.useMock = false;
          this.poNotification.success(`Bem-vindo ${usuario}!`);
        } else {
          throw new Error('Token não encontrado na resposta');
        }
      }),
      catchError(error => {
        console.error('❌ Erro na autenticação OAuth2:', error);
        
        if (error.status === 401) {
          this.poNotification.error('Usuário ou senha inválidos');
        } else if (error.status === 400) {
          this.poNotification.error('Requisição inválida - verifique os parâmetros');
        } else {
          this.poNotification.warning('Servidor indisponível. Usando modo desenvolvimento.');
        }
        
        return this.mockLogin(usuario, senha);
      })
    );
  }

  private mockLogin(usuario: string, senha: string): Observable<any> {
    console.log('🎭 Usando mock login');
    
    return of({
      access_token: 'mock-token-' + Date.now(),
      token_type: 'bearer',
      expires_in: 3600,
      scope: 'read write'
    }).pipe(
      delay(1000),
      tap(response => {
        this.saveToken(response.access_token);
        this.useMock = true;
        this.poNotification.success(`Bem-vindo ${usuario}! (Modo Desenvolvimento)`);
      })
    );
  }

  getOrders(filter: string = ''): Observable<{items: OrderItem[]}> {
    this.loadToken();

    console.log('🔍 DEBUG getOrders - Status:', {
    token: this.authToken ? `Presente (${this.authToken.substring(0, 20)}...)` : 'Ausente',
    useMock: this.useMock,
    tokenLength: this.authToken?.length
    });


    if (this.useMock) {
      console.log('🔄 Usando dados de exemplo (mock ativo)');
      return this.mockGetOrders(filter);
    }

    console.log('📦 Buscando pedidos reais com token...');

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${this.authToken}`,
      'Content-Type': 'application/json'
    });

    const url = `${this.apiBaseUrl}/OrderTrackingService/items`;
    const params = filter ? { params: { filter } } : {};

    console.log('📤 Request para pedidos:', { url, hasToken: !!this.authToken });

    return this.http.get<any>(url, { headers, ...params }).pipe(
      map(response => {
        console.log('✅ Pedidos reais obtidos com sucesso!', response);
        
        let items: OrderItem[] = [];
        
        if (Array.isArray(response)) {
          items = response;
        } else if (response.items && Array.isArray(response.items)) {
          items = response.items;
        } else if (response.data && Array.isArray(response.data)) {
          items = response.data;
        } else if (response.value && Array.isArray(response.value)) {
          items = response.value;
        }
        
        console.log(`📊 ${items.length} pedidos processados`);
        return { items };
      }),
      catchError(error => {
        console.error('❌ Erro ao buscar pedidos reais:', error);
        
        if (error.status === 401) {
          this.poNotification.error('Token expirado ou inválido. Faça login novamente.');
          this.clearToken();
        } else if (error.status === 404) {
          this.poNotification.warning('Endpoint não encontrado. Usando dados de exemplo.');
        } else {
          this.poNotification.warning('Servidor indisponível. Usando dados de exemplo.');
        }
        
        this.useMock = true;
        return this.mockGetOrders(filter);
      })
    );
  }

  private mockGetOrders(filter: string = ''): Observable<{items: OrderItem[]}> {
    const mockData: OrderItem[] = [
      {
        id: '1',
        orderId: 'PED001',
        productCode: 'PROD001',
        productName: 'Notebook Dell Inspiron 15',
        quantity: 1,
        value: 2500.00,
        deliveryDate: '2024-01-15',
        status: 'processando'
      },
      {
        id: '2',
        orderId: 'PED002', 
        productCode: 'PROD002',
        productName: 'Mouse Logitech MX Master 3',
        quantity: 2,
        value: 299.90,
        deliveryDate: '2024-01-18',
        status: 'entregue'
      },
      {
        id: '3',
        orderId: 'PED003',
        productCode: 'PROD003', 
        productName: 'Teclado Mecânico Redragon',
        quantity: 1,
        value: 450.00,
        deliveryDate: '2024-01-20',
        status: 'transito'
      },
      {
        id: '4',
        orderId: 'PED004',
        productCode: 'PROD004',
        productName: 'Monitor Samsung 24"',
        quantity: 1,
        value: 899.00,
        deliveryDate: '2024-01-22',
        status: 'separacao'
      }
    ];

    let filteredItems = mockData;
    if (filter && filter.trim() !== '') {
      const filterLower = filter.toLowerCase();
      filteredItems = mockData.filter(item => 
        item.orderId.toLowerCase().includes(filterLower) || 
        item.productCode.toLowerCase().includes(filterLower) ||
        item.productName.toLowerCase().includes(filterLower) ||
        item.status.toLowerCase().includes(filterLower)
      );
    }

    return of({ items: filteredItems }).pipe(delay(800));
  }

  getUserInfo(): Observable<UserInfo> {
    if (this.authToken && !this.useMock) {
      const headers = new HttpHeaders({
        'Authorization': `Bearer ${this.authToken}`,
        'Content-Type': 'application/json'
      });

      return this.http.get<any>(`${this.apiBaseUrl}/api/portal/v1/userinfo`, { headers }).pipe(
        map(response => this.mapUserInfo(response)),
        catchError(error => {
          console.error('Erro ao buscar userinfo real:', error);
          return this.mockGetUserInfo();
        })
      );
    }

    return this.mockGetUserInfo();
  }

  private mapUserInfo(response: any): UserInfo {
    return {
      codUsuario: response.userCode || response.codUsuario || response.usuario || '001',
      nomeUsuario: response.userName || response.nomeUsuario || response.nome || 'Usuário Protheus',
      codEmpresa: response.companyCode || response.codEmpresa || response.empresa || '01',
      nomeEmpresa: response.companyName || response.nomeEmpresa || response.empresaNome || 'EMPRESA PRINCIPAL LTDA',
      codFilial: response.branchCode || response.codFilial || response.filial || '01',
      nomeFilial: response.branchName || response.nomeFilial || response.filialNome || 'FILIAL MATRIZ'
    };
  }

  private mockGetUserInfo(): Observable<UserInfo> {
    return of({
      codUsuario: '001',
      nomeUsuario: 'Usuário Protheus',
      codEmpresa: '01',
      nomeEmpresa: 'EMPRESA PRINCIPAL LTDA',
      codFilial: '01',
      nomeFilial: 'FILIAL MATRIZ'
    }).pipe(delay(300));
  }

  getStatus(recno: string): Observable<StatusItem[]> {
  console.log('🔍 Buscando status para recno:', recno, 'Tipo:', typeof recno);
  
  if (this.authToken && !this.useMock) {
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${this.authToken}`,
      'Content-Type': 'application/json'
    });

    // CORREÇÃO: Use recno como parâmetro, não orderId
    const url = `${this.apiBaseUrl}/OrderTrackingService/status?recno=${recno}`;
    console.log('📤 Request para status:', url);

    return this.http.get<any[]>(url, { headers }).pipe(
      tap(response => {
        console.log('✅ Status real obtido:', response);
      }),
      catchError(error => {
        console.error('❌ Erro ao buscar status real:', error);
        console.error('🔍 Detalhes do erro:', {
          status: error.status,
          statusText: error.statusText,
          message: error.message,
          url: error.url
        });
        
        // Se for 500, há erro no servidor - use mock
        if (error.status === 500) {
          console.log('🔧 Erro interno no servidor. Usando dados simulados.');
          return this.mockGetStatus(recno);
        }
        
        // Para outros erros, também use mock como fallback
        return this.mockGetStatus(recno);
      })
    );
  }

  console.log('🔄 Usando mock para status');
  return this.mockGetStatus(recno);
}

  

  private mockGetStatus(recno: string): Observable<StatusItem[]> {
  console.log('🎭 Usando mock para recno:', recno, 'Tipo:', typeof recno);
  
  // Converte para string para garantir que tenha o método slice
  const recnoStr = recno.toString();
  const lastDigit = parseInt(recnoStr.slice(-1)) || 0;
  
  console.log('🔢 Last digit calculado:', lastDigit);
  
  // Status base sempre presente
  const baseStatus: StatusItem[] = [
    {
      label: 'Pedido Recebido',
      description: `Pedido registrado no sistema (RECNO: ${recnoStr})`,
      status: 'done',
      date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      label: 'Análise de Crédito',
      description: 'Crédito aprovado automaticamente',
      status: 'done',
      date: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString()
    }
  ];

  // Adiciona status baseado no último dígito do recno
  if (lastDigit % 3 === 0) {
    // Pedidos com recno terminando em 0,3,6,9 - completos
    baseStatus.push(
      {
        label: 'Separação de Estoque',
        description: 'Produtos separados com sucesso',
        status: 'done',
        date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        label: 'Faturamento',
        description: 'Nota fiscal emitida',
        status: 'done',
        date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        label: 'Expedição',
        description: 'Pedido expedido para transporte',
        status: 'done',
        date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
      }
    );
  } else if (lastDigit % 3 === 1) {
    // Pedidos com recno terminando em 1,4,7 - em andamento
    baseStatus.push(
      {
        label: 'Separação de Estoque',
        description: 'Produtos sendo separados',
        status: 'done',
        date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        label: 'Faturamento',
        description: 'Aguardando emissão de NF',
        status: 'pending',
        date: new Date().toISOString()
      },
      {
        label: 'Expedição',
        description: 'Aguardando expedição',
        status: 'pending',
        date: new Date().toISOString()
      }
    );
  } else {
    // Pedidos com recno terminando em 2,5,8 - bloqueados
    baseStatus.push(
      {
        label: 'Separação de Estoque',
        description: 'Bloqueado - análise financeira',
        status: 'error',
        date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        label: 'Faturamento',
        description: 'Bloqueado - pendência comercial',
        status: 'error',
        date: new Date().toISOString()
      }
    );
  }

  return of(baseStatus).pipe(delay(600));
}

// No final do ProtheusService, adicione:
isUsingMock(): boolean {
  return this.useMock;
}

isAuthenticated(): boolean {
  return !!this.authToken;
}
}