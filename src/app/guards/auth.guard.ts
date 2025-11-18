import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { ProtheusService } from '../services/protheus.services';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {

  constructor(
    private router: Router,
    private protheusService: ProtheusService
  ) {}

  canActivate(): boolean {
    if (this.protheusService.isAuthenticated()) {
      return true;
    } else {
      this.router.navigate(['/login']);
      return false;
    }
  }
}