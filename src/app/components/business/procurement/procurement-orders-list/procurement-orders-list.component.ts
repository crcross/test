import { Component, inject, Input, OnInit, signal } from '@angular/core';
import { OrderResponseDTO } from '../../../../api';
import {
  CurrencyPipe,
  DatePipe,
  LowerCasePipe,
  NgClass,
} from '@angular/common';
import { PaginatedResponse } from '../../../../models/api_response/paginator';
import { SearchBarComponent } from 'standards-components';
import { NavItemService } from 'standards-components';
import { PaginatorComponent } from 'standards-components';

@Component({
  selector: 'app-procurement-orders-list',
  templateUrl: './procurement-orders-list.component.html',
  styleUrls: ['./procurement-orders-list.component.css'],
  imports: [
    NgClass,
    DatePipe,
    CurrencyPipe,
    SearchBarComponent,
    LowerCasePipe,
    PaginatorComponent,
  ],
})
export class ProcurementOrdersListComponent implements OnInit {
  @Input() title: string = 'Orders';
  @Input() orders!: PaginatedResponse<OrderResponseDTO>;
  isEditMode = signal<boolean>(false);
  private navService = inject(NavItemService);

  ngOnInit() {}

  viewOrderDetails(orderId: string) {
    this.navService.goToUrl(`procurement/purchase-orders/${orderId}`);
  }
  addOrders() {
    /* open order assignment modal */
  }
}
