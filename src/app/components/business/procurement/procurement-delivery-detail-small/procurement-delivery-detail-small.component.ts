import { CurrencyPipe, DatePipe, NgClass } from '@angular/common';
import { Component, Input, OnInit } from '@angular/core';
import { DeliveryResponseDTO } from '../../../../api';

@Component({
  selector: 'app-procurement-delivery-detail-small',
  templateUrl: './procurement-delivery-detail-small.component.html',
  styleUrls: ['./procurement-delivery-detail-small.component.css'],
  imports: [NgClass, DatePipe],
})
export class ProcurementDeliveryDetailSmallComponent implements OnInit {
  @Input() delivery: DeliveryResponseDTO | null = null;

  ngOnInit() {}

  onDeliveryClick(id: string) {}

  cleanDeliveryId(id: string) {
    return id.replace('-', '');
  }
}
