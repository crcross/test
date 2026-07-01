import { Injectable } from '@angular/core';
import {
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
  HttpErrorResponse,
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Router } from '@angular/router';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private router: Router) {}

  intercept(
    req: HttpRequest<any>,
    next: HttpHandler,
  ): Observable<HttpEvent<any>> {
    const csrfToken = localStorage.getItem('x-csrf-token');

    const cloned = req.clone({
      setHeaders: csrfToken ? { 'x-csrf-token': csrfToken } : {},
      withCredentials: true,
    });

    return next.handle(cloned).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status === 401 || error.status === 403) {
          console.warn('Unauthorized - redirecting to login');
          this.router.navigate(['/login']);
        }
        return throwError(() => error);
      }),
    );
  }
}
