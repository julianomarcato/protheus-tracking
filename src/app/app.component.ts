import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet } from '@angular/router';
import { 
  PoMenuItem, 
  PoMenuModule, 
  PoPageModule, 
  PoToolbarModule,
  PoContainerModule,
  PoTagModule
} from '@po-ui/ng-components';
import { AuthService } from '../app/services/auth.services';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    PoToolbarModule,
    PoMenuModule,
    PoPageModule,
    PoContainerModule,
    PoTagModule,    
    RouterOutlet
  ],
  templateUrl: './app.component.html'
})
export class AppComponent implements OnInit {
  title = 'Protheus Tracking'; 
  public menus: Array<PoMenuItem> = [];
  usuarioLogado: string = 'Usuário';
  isLoggedIn: boolean = false;

  constructor(
    private router: Router,
    public authService: AuthService
  ) {}

  ngOnInit() {
    this.checkAuthStatus();
    this.initMenu();
  }

  private initMenu() {
    this.menus = [
      { 
        label: 'Tracking de Pedidos', 
        action: () => this.goToTracking(), 
        icon: 'po-icon po-icon-truck', 
        shortLabel: 'Tracking' 
      },
      { 
        label: 'Sair', 
        action: () => this.logout(), 
        icon: 'po-icon po-icon-exit',
        shortLabel: 'Sair'
      }
    ];
  }

  private checkAuthStatus() {
    this.isLoggedIn = this.authService.isAuthenticated();
    
    if (this.isLoggedIn) {
      this.loadUserInfo();
    } else {
      this.router.navigate(['/login']);
    }
  }

  private loadUserInfo() {
    const userInfo = this.authService.getUserInfo();
    if (userInfo) {
      this.usuarioLogado = userInfo.nomeUsuario;
    } else {
      this.usuarioLogado = 'Usuário Teste';
    }
  }

  private goToTracking() {
    this.router.navigate(['/tracking']);
  }

  private logout() {
    this.authService.logout();
    this.isLoggedIn = false;
    this.usuarioLogado = 'Usuário';
    this.router.navigate(['/login']);
  }
}