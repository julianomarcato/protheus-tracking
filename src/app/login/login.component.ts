import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { PoPageLoginModule } from '@po-ui/ng-templates';
import { PoNotificationService, PoDialogService } from '@po-ui/ng-components';
import { AuthService } from '../services/auth.services';

@Component({
 selector: 'app-login',
 standalone: true,
 imports: [PoPageLoginModule], // Correto!
 templateUrl: './login.component.html',
 styleUrls: ['./login.component.css']
})
export class LoginComponent {
 
 productName: string = 'Tracking de Pedidos'; // Mudei o nome
 environment: string = 'Protheus ERP';
 loading: boolean = false;

 constructor(
  private router: Router,
  private poNotification: PoNotificationService,
  private poDialog: PoDialogService,
  private authService: AuthService
 ) {}

 /**
 * Método chamado ao submeter o login
 */
 async onLoginSubmit(formData: any) {
  this.loading = true;

  try {
   const success = await this.authService.login(formData.login, formData.password);
   
   if (success) {
        // --- AQUI ESTÁ A CORREÇÃO ---
    this.router.navigate(['/order-tracking']); // <-- Trocado de '/view'
   }
  } catch (error) {
   console.error('Erro no processo de login:', error);
   this.poNotification.error('Erro durante o login');
  } finally {
   this.loading = false;
  }
 }

 /**
 * Método para esqueci minha senha
 */
 onForgotPassword() {
    // (Seu código, perfeito)
  this.poDialog.alert({
   title: 'Recuperação de Senha',
   message: 'Entre em contato com o administrador do sistema para redefinir sua senha.',
   ok: () => console.log('Fechado')
  });
 }
}