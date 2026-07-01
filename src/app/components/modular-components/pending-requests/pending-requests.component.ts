import { Component, inject, OnInit } from '@angular/core';
import { NetworkService } from '../services/network.service';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-pending-requests',
  templateUrl: './pending-requests.component.html',
  styleUrls: ['./pending-requests.component.css'],
  imports: [DatePipe],
})
export class PendingRequestsComponent implements OnInit {
  networkService = inject(NetworkService);
  constructor() {}

  get pendingItems() {
    return this.networkService.getQueue();
  }
  ngOnInit() {}
}
