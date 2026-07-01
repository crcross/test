// ===============================================
// calendar.component.ts
// ===============================================
import { DatePipe, TitleCasePipe } from '@angular/common';
import { Component, OnInit, Input, Output, EventEmitter } from '@angular/core';
import { Router } from '@angular/router';

export interface PTORequest {
  id: string;
  employee_id: string;
  employeeName?: string;
  start_date: Date;
  start_time: string;
  end_date: Date;
  end_time: string;
  hours_requested: number;
  status:
    | 'SUBMITTED'
    | 'APPROVED'
    | 'DENIED'
    | 'NEEDS_REVISION'
    | 'RESUBMITTED';
  category?: { name: string; code: string };
  notes?: string;
}

export type CalendarView = 'day' | '3day' | 'week' | 'month';

interface CalendarEvent {
  id: string;
  title: string;
  startDate: Date;
  endDate: Date;
  status: string;
  data: any;
}

@Component({
  selector: 'app-calendar',
  templateUrl: './calendar.component.html',
  imports: [TitleCasePipe, DatePipe],
})
export class CalendarComponent implements OnInit {
  @Input() events: PTORequest[] = [];
  @Input() initialView: CalendarView = 'month';
  @Input() canNavigateToDetail = true;
  @Output() eventClick = new EventEmitter<PTORequest>();

  currentDate: Date = new Date();
  view: CalendarView = 'month';
  calendarEvents: CalendarEvent[] = [];

  monthDays: Date[] = [];
  weekDays: Date[] = [];
  threeDays: Date[] = [];
  hours: number[] = Array.from({ length: 24 }, (_, i) => i);
  weekDayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  constructor(private router: Router) {}

  ngOnInit(): void {
    this.view = this.initialView;
    this.updateCalendarDays();
    this.convertEvents();
  }

  ngOnChanges(): void {
    this.convertEvents();
  }

  navigate(direction: number): void {
    const newDate = new Date(this.currentDate);

    switch (this.view) {
      case 'day':
        newDate.setDate(this.currentDate.getDate() + direction);
        break;
      case '3day':
        newDate.setDate(this.currentDate.getDate() + direction * 3);
        break;
      case 'week':
        newDate.setDate(this.currentDate.getDate() + direction * 7);
        break;
      case 'month':
        newDate.setMonth(this.currentDate.getMonth() + direction);
        break;
    }

    this.currentDate = newDate;
    this.updateCalendarDays();
  }

  goToToday(): void {
    this.currentDate = new Date();
    this.updateCalendarDays();
  }

  changeView(view: any): void {
    this.view = view;
    this.updateCalendarDays();
  }

  private updateCalendarDays(): void {
    switch (this.view) {
      case 'month':
        this.monthDays = this.generateMonthDays();
        break;
      case 'week':
        this.weekDays = this.generateWeekDays();
        break;
      case '3day':
        this.threeDays = this.generate3Days();
        break;
    }
  }

  private generateMonthDays(): Date[] {
    const year = this.currentDate.getFullYear();
    const month = this.currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());

    const days: Date[] = [];
    const currentDay = new Date(startDate);

    for (let i = 0; i < 42; i++) {
      days.push(new Date(currentDay));
      currentDay.setDate(currentDay.getDate() + 1);
    }

    return days;
  }

  private generateWeekDays(): Date[] {
    const startOfWeek = new Date(this.currentDate);
    startOfWeek.setDate(this.currentDate.getDate() - this.currentDate.getDay());

    const days: Date[] = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(startOfWeek);
      day.setDate(startOfWeek.getDate() + i);
      days.push(day);
    }

    return days;
  }

  private generate3Days(): Date[] {
    const days: Date[] = [];
    for (let i = 0; i < 3; i++) {
      const day = new Date(this.currentDate);
      day.setDate(this.currentDate.getDate() + i);
      days.push(day);
    }
    return days;
  }

  private convertEvents(): void {
    this.calendarEvents = this.events.map((req) => ({
      id: req.id,
      title: req.employeeName || 'PTO Request',
      startDate: this.combineDateAndTime(req.start_date, req.start_time),
      endDate: this.combineDateAndTime(req.end_date, req.end_time),
      status: req.status,
      data: req,
    }));
  }

  private combineDateAndTime(date: Date, time: string): Date {
    const combined = new Date(date);
    const [hours, minutes] = time.split(':').map(Number);
    combined.setHours(hours, minutes, 0, 0);
    return combined;
  }

  getEventsForDate(date: Date): CalendarEvent[] {
    const checkDate = new Date(date);
    checkDate.setHours(12, 0, 0, 0);

    return this.calendarEvents.filter((event) => {
      const eventStart = new Date(event.startDate);
      const eventEnd = new Date(event.endDate);
      eventStart.setHours(0, 0, 0, 0);
      eventEnd.setHours(23, 59, 59, 999);

      return checkDate >= eventStart && checkDate <= eventEnd;
    });
  }

  isCurrentMonth(date: Date): boolean {
    return date.getMonth() === this.currentDate.getMonth();
  }

  isToday(date: Date): boolean {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  }

  onEventClick(event: CalendarEvent): void {
    this.eventClick.emit(event.data);

    if (this.canNavigateToDetail) {
      this.router.navigate(['/time-off/requests', event.id]);
    }
  }

  getEventPosition(event: CalendarEvent): { top: number; height: number } {
    const startHour = event.startDate.getHours();
    const startMin = event.startDate.getMinutes();
    const endHour = event.endDate.getHours();
    const endMin = event.endDate.getMinutes();

    const pixelsPerHour = this.view === 'day' ? 64 : 48;

    const top = (startHour + startMin / 60) * pixelsPerHour;
    const height =
      (endHour + endMin / 60 - (startHour + startMin / 60)) * pixelsPerHour;

    return { top, height };
  }

  formatTime(hour: number): string {
    if (hour === 0) return '12 AM';
    if (hour < 12) return `${hour} AM`;
    if (hour === 12) return '12 PM';
    return `${hour - 12} PM`;
  }

  formatEventTime(date: Date): string {
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  getStatusClasses(status: string): string {
    const baseClasses = 'border-l-4 rounded';
    switch (status) {
      case 'APPROVED':
        return `${baseClasses} bg-green-50 border-green-500 text-green-800`;
      case 'SUBMITTED':
      case 'RESUBMITTED':
        return `${baseClasses} bg-yellow-50 border-yellow-500 text-yellow-800`;
      case 'DENIED':
        return `${baseClasses} bg-red-50 border-red-500 text-red-800`;
      case 'NEEDS_REVISION':
        return `${baseClasses} bg-blue-50 border-blue-500 text-blue-800`;
      default:
        return `${baseClasses} bg-gray-50 border-gray-500 text-gray-800`;
    }
  }

  getDateDisplay(): string {
    if (this.view === 'day') {
      return this.currentDate.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
    }
    return this.currentDate.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }
}

// ===============================================
// USAGE EXAMPLE
// ===============================================
/*
In your parent component:

<app-calendar
  [events]="ptoRequests"
  [initialView]="'month'"
  [canNavigateToDetail]="true"
  (eventClick)="onPTORequestClick($event)">
</app-calendar>

In your parent component TypeScript:
ptoRequests: PTORequest[] = [];
onPTORequestClick(request: PTORequest): void {
  console.log('Clicked:', request);
}
*/
