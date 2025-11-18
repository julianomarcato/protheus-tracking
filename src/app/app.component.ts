import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet } from '@angular/router';
import { 
 PoMenuItem, 
 PoMenuModule, 
 PoPageModule, 
 PoToolbarModule,
 PoDividerModule,
 PoWidgetModule,
 PoButtonModule,
 PoContainerModule
} from '@po-ui/ng-components';
import { ProtheusLibCoreModule } from '@totvs/protheus-lib-core';
import { ProAppConfigService } from '@totvs/protheus-lib-core';
import { AuthService } from './services/auth.services';
import { ProtheusService } from './services/protheus.services';

@Component({
 selector: 'app-root',
 standalone: true,
 imports: [
  CommonModule,
  PoToolbarModule,
  PoMenuModule,
  PoPageModule,
  PoDividerModule,
  PoWidgetModule,
  PoButtonModule,
  PoContainerModule,
  ProtheusLibCoreModule,
  RouterOutlet
 ],
 templateUrl: './app.component.html',
 styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit{
 title = 'protheus-tracking'; 

 usuarioLogado: string = '';
 empresaInfo: string = '';
 isProtheusConnected: boolean = false;

 constructor(
  private proAppConfigService: ProAppConfigService, 
  private router: Router,
  public authService: AuthService,
  private protheusService: ProtheusService
 ) {
  this.initializeApp();
  this.protheusService.initializeConnectionTest();
 }

 

 async ngOnInit() {
    // (O seu ngOnInit continua o mesmo)
  this.usuarioLogado = this.authService.getUsuarioLogado() || '';
  await this.checkProtheusConnection();
  
  const userInfo = this.authService.getUserInfo();
  if (userInfo) {
   this.empresaInfo = `${userInfo.nomeEmpresa} - ${userInfo.nomeFilial}`;
  }
 }

 private initializeApp() {
    // (O seu initializeApp continua o mesmo)
  if (!this.proAppConfigService.insideProtheus()) {
   this.proAppConfigService.loadAppConfig();
   sessionStorage.setItem("insideProtheus", "0");
  } else {
   sessionStorage.setItem("insideProtheus", "1");
  }
 }

  // --- INÍCIO DA CORREÇÃO ---
  // Ajustamos o menu para usar 'link' em vez de 'action' para navegar
 readonly menus: Array<PoMenuItem> = [
  { 
   label: 'Tracking de Pedidos', 
      // Esta é a rota do nosso app.routes.ts
   link: '/order-tracking',  // <-- MUDANÇA PRINCIPAL
   icon: 'po-icon-clipboard', 
   shortLabel: 'Tracking' 
  },
  // (Mantive o Sair, pois ele usa uma 'action' que não é navegação)
  { 
   label: 'Sair',       
   action: this.logout.bind(this),  
   icon: 'po-icon-exit',   
   shortLabel: 'Sair' 
  }
 ];
  // --- FIM DA CORREÇÃO ---

 private async checkProtheusConnection() {
    // (O seu checkProtheusConnection continua o mesmo)
  try {
   const status = await this.authService.checkProtheusStatus();
   this.isProtheusConnected = status.connected;
   if (this.isProtheusConnected) { console.log('✅ Conectado ao Protheus'); } 
      else { console.log('🔶 Protheus offline - Modo desenvolvimento'); }
  } catch (error) {
   console.error('Erro ao verificar conexão com Protheus:', error);
   this.isProtheusConnected = false;
  }
 }
 
  // --- REMOVEMOS AS FUNÇÕES DE NAVEGAÇÃO ANTIGAS ---
 // private viewClick() ... (removido)
 // private aboutClick() ... (removido)
 // private irParaAuditorias() ... (removido)
 // private irParaAgenda() ... (removido)

 private logout() {
  this.authService.logout();
 }

 async reconnectProtheus() {
    // (O seu reconnectProtheus continua o mesmo)
  const success = await this.authService.reconnectProtheus();
  if (success) {
   this.isProtheusConnected = true;
   const userInfo = this.authService.getUserInfo();
   if (userInfo) {
    this.empresaInfo = `${userInfo.nomeEmpresa} - ${userInfo.nomeFilial}`;
   }
  }
 }

  // (O seu profileActions continua o mesmo)
 public readonly profileActions = [
  { label: 'Sair', action: this.logout.bind(this), icon: 'po-icon-exit' }
 ];
}