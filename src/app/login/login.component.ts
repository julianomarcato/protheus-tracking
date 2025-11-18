import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

// Importações CORRETAS do PO UI
import { 
  PoNotificationService,
  PoDialogService,
  PoContainerModule,
  PoInfoModule
} from '@po-ui/ng-components';

import { PoPageLoginModule } from '@po-ui/ng-templates';
import { ProtheusService } from '../services/protheus.services';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    // Módulos do PO UI
    PoPageLoginModule,
    PoContainerModule,
    PoInfoModule
  ],
  templateUrl: './login.component.html'
})
export class LoginComponent {
  
  loading: boolean = false;

  constructor(
    public protheusService: ProtheusService,
    private router: Router,
    private poNotification: PoNotificationService,
    private poDialog: PoDialogService
  ) {}

  /**
   * Método chamado ao submeter o formulário de login
   */
  onLoginSubmit(formData: any) {
    this.loading = true;

    this.protheusService.login(formData.login, formData.password).subscribe({
      next: (response) => {
        this.loading = false;
        this.poNotification.success('Login realizado com sucesso!');
        this.router.navigate(['/tracking']);
      },
      error: (error) => {
        this.loading = false;
        this.poNotification.error('Login falhou! Verifique suas credenciais.');
      }
    });
  }

  /**
   * Método para "Esqueci minha senha"
   */
  onForgotPassword() {
    this.poDialog.alert({
      title: 'Recuperação de Senha',
      message: 'Entre em contato com o administrador do sistema para redefinir sua senha.',
      ok: () => console.log('Modal de recuperação fechado')
    });
  }

  /**
   * Método para quando ocorre erro no login
   */
  onLoginError(detail: any) {
    console.error('Erro no processo de login:', detail);
    this.poNotification.error('Erro durante a autenticação');
  }
}