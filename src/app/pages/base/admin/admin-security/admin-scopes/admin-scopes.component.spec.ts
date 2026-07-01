/* tslint:disable:no-unused-variable */
import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DebugElement } from '@angular/core';

import { AdminScopesComponent } from './admin-scopes.component';

describe('AdminScopesComponent', () => {
  let component: AdminScopesComponent;
  let fixture: ComponentFixture<AdminScopesComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [AdminScopesComponent],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AdminScopesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
