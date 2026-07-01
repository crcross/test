import { Component, inject, OnInit } from '@angular/core';
import { AppSelectorService } from 'standards-components';
import { NavItemService } from 'standards-components';
import { UpperCasePipe } from '@angular/common';
import { RouteGrouperComponent } from 'standards-components';

@Component({
  selector: 'app-app-selector',
  templateUrl: './app-selector.component.html',
  styleUrls: ['./app-selector.component.css'],
  imports: [UpperCasePipe, RouteGrouperComponent],
})
export class AppSelectorComponent implements OnInit {
  private appSelectorService = inject(AppSelectorService);
  private navService = inject(NavItemService);

  appPermissions = this.navService.modules;

  ngOnInit() {}

  goToUrl(url: string, appId: number) {
    this.navService.goToUrl(url);
    this.appSelectorService.setSelectedApp(appId);
  }
}
