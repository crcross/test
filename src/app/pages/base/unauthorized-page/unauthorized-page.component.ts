import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-unauthorized-page',
  templateUrl: './unauthorized-page.component.html',
})
export class UnauthorizedPageComponent implements OnInit {
  private router = inject(Router);

  ngOnInit() {}

  navigateUrl(route: string) {
    this.router.navigate([route]);
  }
}
