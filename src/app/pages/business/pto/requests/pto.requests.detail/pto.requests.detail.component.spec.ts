/* tslint:disable:no-unused-variable */
import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DebugElement } from '@angular/core';

import { Pto.requests.detailComponent } from './pto.requests.detail.component';

describe('Pto.requests.detailComponent', () => {
  let component: Pto.requests.detailComponent;
  let fixture: ComponentFixture<Pto.requests.detailComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ Pto.requests.detailComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(Pto.requests.detailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
