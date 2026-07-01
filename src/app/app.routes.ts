import { Route, Routes } from '@angular/router';
import { AuthGuard } from 'standards-components';
import { AdminComponent } from './pages/base/admin/admin.component';
import { DashboardComponent } from './pages/base/dashboard/dashboard.component';
import { ForgotPasswordComponent } from './pages/base/forgot-password/forgot-password.component';
import { LoginPageComponent } from './pages/base/login-page/login-page.component';
import { MyProfileComponent } from './pages/base/my-profile/my-profile.component';
import { NotFoundPageComponent } from './pages/base/not-found-page/not-found-page.component';
import { RegisterUserComponent } from './pages/base/register-user/register-user.component';
import { ResetPasswordComponent } from './pages/base/reset-password/reset-password.component';
import { AdminSecurityComponent } from './pages/base/admin/admin-security/admin-security.component';
import { AppSelectorComponent } from './pages/function/app-selector/app-selector.component';
import { UsersListComponent } from './components/function/users-list/users-list.component';
import { AdminRolesDetailComponent } from './pages/base/admin/admin-security/admin-roles/admin-roles-detail/admin-roles-detail.component';
import { AdminUserDetailComponent } from './pages/base/admin/admin-user-detail/admin-user-detail.component';
import { AuthCallbackComponent } from './pages/base/auth-callback/auth-callback.component';
import { OneTimePasscodeComponent } from './pages/base/one-time-passcode/one-time-passcode.component';
import { CalendarComponent } from './components/function/calendar/calendar.component';
import { WarehouseItemService } from './api';
import { Permissions } from './constants/permissions.enum';
export enum RouteGroups {
  Base = 'My Stuff',
  Operations = 'Warehouse',
}
export const routes: ICustomRoute[] = [
  { path: '', redirectTo: '/home', pathMatch: 'full' },
  { path: 'login', component: LoginPageComponent },
  { path: 'auth/login/callback', component: AuthCallbackComponent },
  { path: 'login/mfa', component: OneTimePasscodeComponent },
  { path: 'register', component: RegisterUserComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'reset-password', component: ResetPasswordComponent },
  {
    path: 'home',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { breadcrumb: 'Home' },
  },
  {
    path: 'my-profile',
    component: MyProfileComponent,
    canActivate: [AuthGuard],
    data: { breadcrumb: 'My Profile' },
  },
  {
    path: 'app-directory',
    component: AppSelectorComponent,
    canActivate: [AuthGuard],
    data: { breadcrumb: 'Apps' },
  },
  {
    path: 'admin',
    component: AdminComponent,
    canActivate: [AuthGuard],
    data: { claims: ['admin'] },
    name: 'Admin',
  },
  {
    path: 'admin/security',
    component: AdminSecurityComponent,
    canActivate: [AuthGuard],
    data: { claims: ['admin'], breadcrumb: 'Security' },
  },
  {
    path: 'admin/security/roles/:id',
    component: AdminRolesDetailComponent,
    canActivate: [AuthGuard],
    data: { claims: ['admin'], breadcrumb: 'Selected Role' },
  },
  {
    path: 'admin/users',
    component: UsersListComponent,
    canActivate: [AuthGuard],
    data: { claims: ['admin'], breadcrumb: 'Users' },
  },
  {
    path: 'admin/users/:id',
    component: AdminUserDetailComponent,
    canActivate: [AuthGuard],
    data: { claims: ['admin'], breadcrumb: 'Selected User' },
  },

  { path: '**', component: NotFoundPageComponent, canActivate: [AuthGuard] },
];

export class RouteNames {
  public static routeNamesObject = routes;
}
export interface ICustomRoute extends Route {
  name?: string;
  icon?: string;
  color?: string;
  group?: string;
  permissions?: string[];
}
