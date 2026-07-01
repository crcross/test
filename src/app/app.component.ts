import { Component, inject, OnInit, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { HeaderToolbarComponent, SearchConfig } from 'standards-components';
import { CommonModule, NgClass } from '@angular/common';
import { SidebarComponent } from 'standards-components';
import { NavItemService } from 'standards-components';
import { UserHelperService } from 'standards-components';
import { LoadingService } from 'standards-components';
import { LoadingSpinnerComponent } from 'standards-components';
import { Unsubscribable } from 'standards-components';
import { FooterToolbarComponent } from 'standards-components';
import { BreakpointStateService } from 'standards-components';
import { AppSelectorService } from 'standards-components';
import { environment } from './environments/environment';
import { of } from 'rxjs';

@Component({
  selector: 'app-root',
  imports: [
    NgClass,
    RouterOutlet,
    HeaderToolbarComponent,
    CommonModule,
    SidebarComponent,
    LoadingSpinnerComponent,
    FooterToolbarComponent,
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent extends Unsubscribable implements OnInit {
  routesReady = signal(false);
  navService = inject(NavItemService);
  userHelperService = inject(UserHelperService);
  private loadingService = inject(LoadingService);
  private breakpointService = inject(BreakpointStateService);
  private appSelectorService = inject(AppSelectorService);

  isMobile = this.breakpointService.isMobile;
  isTablet = this.breakpointService.isTablet;
  isDesktop = this.breakpointService.isDesktop;
  sideNavBar = this.navService.navToggle;
  selectedApp = this.appSelectorService.selectedApp;

  isDevelopment = environment.isDevelopment;

  title = 'ACO MGMT';
  isGoodUrl: boolean = false;
  activeUrl: string = '';

  navItems = this.navService.navItems;
  loadingSpinner = this.loadingService.loadingSpinner;
  urlsNotIncluded = [
    '/login',
    '/register',
    '/',
    '/reset-password',
    '/forgot-password',
    '/auth/login/callback',
    '/login/mfa',
  ];

  constructor(private router: Router) {
    super();
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.navService.setDefaultNavItems();
      }
      this.isGoodUrl = !this.urlsNotIncluded.some(
        (url) =>
          this.router.url === url || this.router.url.startsWith(url + '?'),
      );
      this.activeUrl = this.router.url;
    });
  }

  configs: SearchConfig[] = [
   
       
          // {
          //   banner: 'Inventory',
          //   icon: 'trolley',
          //   serviceCall: () => of([{name: 'result 1'}] ),
          //   displayValue: (p: { name: any; }) => p.name,
          //   onSelect: (p: { id: any; }) => {
          //     console.log(p);
          //     this.router.navigateByUrl(`/editwarehouseinventory/${p.id}`);
          //   },
          // },
       
  ];

  async ngOnInit(): Promise<void> {
    console.log('Reloading...');
    await this.userHelperService.loadUser();
this.routesReady.set(true);
    // this.breakpointObserver
    //   .observe([
    //     Breakpoints.XSmall,
    //     Breakpoints.Small,
    //     Breakpoints.Medium,
    //     Breakpoints.Large,
    //     Breakpoints.XLarge,
    //   ])
    //   .pipe(takeUntil(this.destroy$))
    //   .subscribe({
    //     next: (result) => {
    //       this.isMobile = result.breakpoints[Breakpoints.XSmall];
    //       this.isTablet = result.breakpoints[Breakpoints.Small];
    //       this.isDesktop =
    //         result.breakpoints[Breakpoints.Medium] ||
    //         result.breakpoints[Breakpoints.Large] ||
    //         result.breakpoints[Breakpoints.XLarge];
    //     },
    //   });
  }
}
