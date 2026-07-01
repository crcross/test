/* tslint:disable:no-unused-variable */
import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DebugElement } from '@angular/core';

import { ProcurementDeliveryDetailSmallComponent } from './procurement-delivery-detail-small.component';

describe('ProcurementDeliveryDetailSmallComponent', () => {
  let component: ProcurementDeliveryDetailSmallComponent;
  let fixture: ComponentFixture<ProcurementDeliveryDetailSmallComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ProcurementDeliveryDetailSmallComponent],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ProcurementDeliveryDetailSmallComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
