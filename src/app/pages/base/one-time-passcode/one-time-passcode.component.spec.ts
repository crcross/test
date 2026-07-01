/* tslint:disable:no-unused-variable */
import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DebugElement } from '@angular/core';

import { OneTimePasscodeComponent } from './one-time-passcode.component';

describe('OneTimePasscodeComponent', () => {
  let component: OneTimePasscodeComponent;
  let fixture: ComponentFixture<OneTimePasscodeComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [OneTimePasscodeComponent],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(OneTimePasscodeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
