import { Component, inject, OnInit } from '@angular/core';
import { DatePipe, NgFor, TitleCasePipe } from '@angular/common';
import { Route, Router } from '@angular/router';
import { UserHelperService } from 'standards-components';
import { NavItemService } from 'standards-components';
import { AppSelectorService } from 'standards-components';
import { take } from 'rxjs';
import { NavigationService, PermissionsService, RouteGrouperComponent } from 'standards-components';

import { RouteGroups, routes } from '../../../app.routes';
import { PermissionsService as pService } from '../../../api';
// import { NotificationsService } from '../../../services/function/notifications.service';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
  imports: [NgFor, TitleCasePipe, DatePipe, RouteGrouperComponent],
})
export class DashboardComponent implements OnInit {
  private userHelperService = inject(UserHelperService);
  private router = inject(Router);
  private navService = inject(NavItemService);
  private appSelectorService = inject(AppSelectorService);
  // private notificationsService = inject(NotificationsService);

  loggedInUser = this.userHelperService.loggedInUser;
  appPermissions = this.navService.modules;
  // activity = this.notificationsService.userNotifications;
  // weeklyEvents = this.notificationsService.weeklyEvents;
  // startOfWeek = this.notificationsService.startOfWeek;

  ngOnInit() {
    this.appSelectorService.clearSelectedApp();
    // this.notificationsService.getWeeklyEvents();
  }

 private navigationService = inject(NavigationService);
  private permissionsService = inject(PermissionsService);
  private roleService = inject(pService);
  
    dashboardModules = [];
  allRoutes: Route[] = [];

  constructor() {
    this.allRoutes = this.router.config;
  }


  getModules() {
    const definedOrder = Object.values(RouteGroups); // ['Operations', 'Accounting', ...]

    const usedGroups = Array.from(
      new Set(
        routes
          .filter(x => x.group)
          .map(x => x.group)
          .filter(group => this.getModuleRoutes(group).length > 0),
      ),
    );
    // Sort by the order defined in the enum
    return definedOrder.filter(group => usedGroups.includes(group));
  }
  getModuleRoutes(moduleName?: string) {
    this.permissionsService.setUserClaims(this.loggedInUser()?.scopes || []);

    const filtered = routes.filter(
      x =>
        x.group &&
        x.group === moduleName &&
        (
          // Array.isArray(x.data?.['claims']) && x.data?.['claims'].length === 0 ||
          // x.permissions?.some(z => this.permissionsService.userHasPermission(z))) &&
         // x.data?.['claims']?.some((z: string) => this.permissionsService.userHasPermission(z))) &&
        (x.path || '').indexOf(':') <= -1 )
    );

    const uniqueByPath = Array.from(new Map(filtered.map(route => [route.name, route])).values());

    return uniqueByPath;
  }

  initializeData() {
    this.userHelperService
      .loadGroups()
      .pipe(take(1))
      .subscribe({
        error: (err) => console.error(err),
      });
    this.userHelperService
      .loadPermissions()
      .pipe(take(1))
      .subscribe({
        error: (err) => console.error(err),
      });
    this.userHelperService
      .loadUsers()
      .pipe(take(1))
      .subscribe({
        error: (err) => console.error(err),
      });
  }

  // navigateTo(app: AppPermissions) {
  //   this.router.navigate([app.url]);
  // }

  goToUrl(url?: string) {
    if (!url) return;
    this.router.navigate([url]);
  }

  // selectApp(app: AppPermissions) {
  //   this.appSelectorService.setSelectedApp(app.id);
  //   this.router.navigate([app.url]);
  // }

  loadWeeklyEvents(eventDate: any) {
    console.log('Datepicker changed!', eventDate);
    // this.notificationsService.getWeeklyEvents(eventDate.target.value);
  }
}

