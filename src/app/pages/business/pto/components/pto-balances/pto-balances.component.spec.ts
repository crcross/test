/* tslint:disable:no-unused-variable */
import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DebugElement } from '@angular/core';

import { PtoBalancesComponent } from './pto-balances.component';

describe('PtoBalancesComponent', () => {
  let component: PtoBalancesComponent;
  let fixture: ComponentFixture<PtoBalancesComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [PtoBalancesComponent],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(PtoBalancesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
