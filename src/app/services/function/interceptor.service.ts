import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { Injectable } from '@angular/core';
import { AuthHelperService } from './function/auth-helper.service';
import { catchError, Observable, throwError } from 'rxjs';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root',
})
// implements HttpInterceptor
export class InterceptorService {
  // constructor(private authHelperService: AuthHelperService, private router: Router) {}
  // intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
  //   if (req.url.includes('/login')) {
  //     return next.handle(req);
  //   }
  //   // const authToken = this.authHelperService.getToken();
  //   const authReq = req.clone({
  //     setHeaders: {
  //       Authorization: authToken ? `Bearer ${authToken}` : ''
  //     }
  //   });
  //   return next.handle(authReq).pipe(
  //     catchError((error: HttpErrorResponse) => {
  //       if (error.status === 401 || error.status === 403) {
  //         this.authHelperService.clearToken();
  //         this.router.navigate(['/login']);
  //       }
  //       throw error;
  //     })
  //   );
  // }
}
