import { NgIf } from '@angular/common';
import { Component, inject, Input, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PeopleHelperService } from '../../../services/base/people/people-helper.service';
import {
  debounceTime,
  takeUntil,
  filter,
  tap,
  switchMap,
  catchError,
  EMPTY,
  Subject,
} from 'rxjs';
import { UserMapper } from '../../../models/mapping/user.mapper';
import { Unsubscribable } from 'standards-components';
import { PeopleResponseDTO, PeopleWriteDTO } from '../../../api';
import { PeopleMapper } from '../../../models/mapping/people/people.mapper';
import { PeopleService } from '../../../api/api/people.service';
import { SnackbarHelperService } from 'standards-components';

@Component({
  selector: 'app-people-detail-form',
  templateUrl: './people-detail-form.component.html',
  styleUrls: ['./people-detail-form.component.css'],
  imports: [NgIf, FormsModule],
})
export class PeopleDetailFormComponent
  extends Unsubscribable
  implements OnInit
{
  private peopleService = inject(PeopleService);
  private peopleHelperService = inject(PeopleHelperService);
  private snackbarService = inject(SnackbarHelperService);
  // selectedPerson = this.peopleHelperService.selectedPerson;

  @Input() selectedPerson: PeopleResponseDTO | null = null;

  editPerson: PeopleWriteDTO | null = null;
  editField: string | null = '';
  maxDOB = new Date().toISOString().split('T')[0]; // today
  private saveSubject = new Subject<string>();

  ngOnInit() {
    if (this.selectedPerson && !this.selectedPerson!.primary_address) {
      this.selectedPerson!.primary_address = {
        id: '',
        street1: '',
        street2: '',
        city: '',
        state: '',
        zipcode: '',
        county: '',
        country: '',
        reference_count: 0,
        is_active: true,
        created_at: '',
        created_by: '',
      };
    }
    if (this.selectedPerson && !this.selectedPerson!.secondary_address) {
      this.selectedPerson!.secondary_address = {
        id: '',
        street1: '',
        street2: '',
        city: '',
        state: '',
        zipcode: '',
        county: '',
        country: '',
        reference_count: 0,
        is_active: true,
        created_at: '',
        created_by: '',
      };
    }

    this.saveSubject
      .pipe(
        debounceTime(250),
        takeUntil(this.destroy$),
        filter(() => !!this.selectedPerson),
        tap(() => {
          this.editField = null;
          this.editPerson = PeopleMapper.toWriteDTO(this.selectedPerson!);
        }),
        switchMap(() =>
          this.peopleService
            .updateApiV1PeopleIdPut(this.selectedPerson!.id!, this.editPerson!)
            .pipe(
              tap((response) => {
                // // console.log('Updated User:', updatedUser);
                const updatedPerson = response.data;
                this.selectedPerson = updatedPerson;
                this.snackbarService.open(`Information Saved`, 'success');
              }),
              catchError((err) => {
                console.error('Failed to save info:', err);
                this.snackbarService.open(
                  err.error?.detail || err.message,
                  'error',
                );
                return EMPTY;
              }),
            ),
        ),
      )
      .subscribe();
  }

  saveField(field: string) {
    if (!this.selectedPerson) return;
    this.saveSubject.next(field);
  }

  isValidDOB(dateStr: string | Date): boolean {
    const date = new Date(dateStr);
    return date instanceof Date && !isNaN(date.getTime()) && date < new Date();
  }
}
