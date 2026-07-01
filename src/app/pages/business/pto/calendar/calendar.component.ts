import { Component, OnInit } from '@angular/core';
import {
  CalendarComponent,
  CalendarEvent,
} from '../../../../components/calendar/calendar.component';

@Component({
  selector: 'app-pto-calendar',
  templateUrl: './calendar.component.html',
  styleUrls: ['./calendar.component.css'],
  imports: [CalendarComponent],
})
export class PtoCalendarComponent implements OnInit {
  constructor() {}

  ngOnInit() {}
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
