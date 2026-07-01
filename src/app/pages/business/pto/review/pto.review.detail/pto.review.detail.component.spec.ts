/* tslint:disable:no-unused-variable */
import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DebugElement } from '@angular/core';

import { Pto.review.detailComponent } from './pto.review.detail.component';

describe('Pto.review.detailComponent', () => {
  let component: Pto.review.detailComponent;
  let fixture: ComponentFixture<Pto.review.detailComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ Pto.review.detailComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(Pto.review.detailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
