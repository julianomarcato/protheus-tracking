import { Routes } from '@angular/router';
import { LoginComponent } from './login/login.component';
import { OrderTrackingComponent } from '../app/pages/order-tracking/order-tracking.component'

export const routes: Routes = [
  { 
    path: 'login', 
    component: LoginComponent 
  },
  { 
    path: 'tracking', 
    component: OrderTrackingComponent 
  },
  { 
    path: '', 
    redirectTo: '/tracking', 
    pathMatch: 'full' 
  },
  { 
    path: '**', 
    redirectTo: '/tracking' 
  }
];