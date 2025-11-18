import { Routes } from '@angular/router';

// 1. Importa o componente standalone que criamos
import { OrderTrackingComponent } from './pages/order-tracking/order-tracking.component';

export const routes: Routes = [
    // 2. Define a rota para carregar o componente
    { 
      path: 'order-tracking', 
      component: OrderTrackingComponent 
    },
    // 3. Redirecionamento da rota raiz
    { 
      path: '', 
      redirectTo: '/order-tracking', 
      pathMatch: 'full' 
    }
];