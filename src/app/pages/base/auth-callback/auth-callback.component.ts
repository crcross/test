import { Component, inject, OnInit } from '@angular/core';
import { AuthHelperService } from 'standards-components';
import { Router } from '@angular/router';
import { LoadingService } from 'standards-components';

@Component({
  selector: 'app-auth-callback',
  templateUrl: './auth-callback.component.html',
  styleUrls: ['./auth-callback.component.css'],
  imports: [],
})
export class AuthCallbackComponent implements OnInit {
  errorMessage: string | null = null;
  private authHelperService = inject(AuthHelperService);
  private loadingService = inject(LoadingService);
  private router = inject(Router);

  ngOnInit(): void {
    this.handleAuthCallback();
  }

  private handleAuthCallback(): void {
    try {
      this.loadingService.setLoadingSpinner(true);
      this.authHelperService.handleCallback().subscribe({
        next: (response) => {
          this.authHelperService.processAuthSuccess(response).then(() => {
            sessionStorage.removeItem('redirectUrl');
          });

          this.loadingService.setLoadingSpinner(false);
        },
        error: (error) => {
          this.loadingService.setLoadingSpinner(false);
          this.errorMessage = error.message || 'Authentication failed';
        },
      });
    } catch (error: any) {
      this.loadingService.setLoadingSpinner(false);
      this.errorMessage = error.message || 'Authentication failed';
    }
  }

  goToLogin(): void {
    this.router.navigate(['/login']);
  }
}
