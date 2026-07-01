/* tslint:disable:no-unused-variable */
import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DebugElement } from '@angular/core';

import { RacksComponent } from './racks.component';

describe('RacksComponent', () => {
  let component: RacksComponent;
  let fixture: ComponentFixture<RacksComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ RacksComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(RacksComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
