import { Component, inject, OnInit } from '@angular/core';
import {
  CalendarComponent,
  CalendarEvent,
} from '../../../components/calendar/calendar.component';
import { NgIf } from '@angular/common';
import { UserHelperService } from 'standards-components';

@Component({
  selector: 'app-pto',
  templateUrl: './pto.component.html',
  imports: [CalendarComponent, NgIf],
})
export class PtoComponent implements OnInit {
  private userHelperService = inject(UserHelperService);
  employee = this.userHelperService.loggedInEmployee;
  person = this.userHelperService.loggedInPerson;

  ngOnInit(): void {}

  timeOffRequests: CalendarEvent[] = [
    {
      date: '2025-06-15',
      status: 'submitted',
      label: 'PTO',
      data: { hours_requested: 8 },
    },
    {
      date: '2025-06-18',
      status: 'approved',
      label: 'PTO',
      data: { hours_requested: 8 },
    },
  ];

  onDateClick(date: Date) {
    // console.log('Clicked date:', date);
    // Show modal to create/edit PTO request
  }
}
