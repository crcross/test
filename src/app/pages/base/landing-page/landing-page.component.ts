import { Component, OnInit } from '@angular/core';
import { MatButton } from '@angular/material/button';
import {
  MatCard,
  MatCardContent,
  MatCardFooter,
  MatCardHeader,
  MatCardTitle,
} from '@angular/material/card';
import { NgFor } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'app-landing-page',
  imports: [
    MatButton,
    MatCard,
    MatCardHeader,
    MatCardTitle,
    MatCardContent,
    MatCardFooter,
    NgFor,
  ],
  templateUrl: './landing-page.component.html',
  styleUrls: ['./landing-page.component.css'],
})
export class LandingPageComponent implements OnInit {
  features = [
    {
      id: 1,
      icon: 'icon1',
      title: 'PO Freight Jacket',
      description: 'Create, Edit, Bundle, & Track POs',
      url: '/login',
    },
    {
      id: 2,
      icon: 'icon2',
      title: 'Pineapple Express',
      description:
        'Start, End, & Monitor Operations with Quality Assurance in Mind',
      url: '/login',
    },
    {
      id: 3,
      icon: 'icon1',
      title: 'Inventory Management',
      description: 'Add, Deplete, & Monitor Inventory Levels',
      url: '/login',
    },
    {
      id: 4,
      icon: 'icon1',
      title: 'Maintenance Requests',
      description: 'Send Maintenance Requests Adhoc',
      url: '/login',
    },
  ];

  constructor(private router: Router) {}

  ngOnInit(): void {}

  goToLink(url: string) {
    this.router.navigate([url]);
  }

  login() {
    this.router.navigate(['/login']);
  }
  register() {
    this.router.navigate(['/register']);
  }
}
