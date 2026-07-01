import { Component, computed, inject, OnInit } from '@angular/core';
import { UserHelperService } from 'standards-components';
import { NgClass, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserDetailFormComponent } from '../../../components/function/user-detail-form/user-detail-form.component';
import {
  catchError,
  debounceTime,
  EMPTY,
  filter,
  map,
  Subject,
  switchMap,
  take,
  takeUntil,
  tap,
} from 'rxjs';
import { PeopleMapper } from '../../../models/mapping/people/people.mapper';
import { Unsubscribable } from 'standards-components';
import { PeopleService } from '../../../api/api/people.service';
import { SnackbarHelperService } from 'standards-components';
import { PeopleDetailFormComponent } from '../../../components/function/people-detail-form/people-detail-form.component';
// import { EmployeeDetailFormComponent } from '../../../components/function/employee-detail-form/employee-detail-form.component';
import { PeopleWriteDTO, UserResponseDTO } from '../../../api';
// import { EmployeeHelperService } from '../../../services/base/people/employee-helper.service';
import { HasScopeDirective } from 'standards-components';

@Component({
  selector: 'app-my-profile',
  templateUrl: './my-profile.component.html',
  styleUrls: ['./my-profile.component.css'],
  imports: [
    NgIf,
    FormsModule,
    UserDetailFormComponent,
    NgClass,
    PeopleDetailFormComponent,
    // EmployeeDetailFormComponent,
    HasScopeDirective,
  ],
})
export class MyProfileComponent extends Unsubscribable implements OnInit {
  private peopleService = inject(PeopleService);
  private userHelperService = inject(UserHelperService);
  // private employeeHelperService = inject(EmployeeHelperService);
  private snackBar = inject(SnackbarHelperService);

  loggedInUser = this.userHelperService.loggedInUser;
  loggedInPerson = this.userHelperService.loggedInPerson;
  // loggedInEmployee = this.userHelperService.loggedInEmployee;

  private saveSubject = new Subject<string>();
  editField: string | null = null;
  editPerson: PeopleWriteDTO | null = null;
  selectedTab: string = 'user';

  ngOnInit() {
    // this.employeeHelperService
    //   .loadAllEmployeesFromApi()
    //   .pipe(take(1))
    //   .subscribe();
    // this.employeeHelperService
    //   .loadDepartmentsFromApi()
    //   .pipe(take(1))
    //   .subscribe();
    // this.employeeHelperService.loadRolesFromApi().pipe(take(1)).subscribe();
    // if (this.loggedInPerson() !== null) {
    //   this.saveSubject
    //     .pipe(
    //       debounceTime(250),
    //       takeUntil(this.destroy$),
    //       filter(() => !!this.loggedInPerson()),
    //       tap(() => {
    //         this.editField = null;
    //         this.editPerson = PeopleMapper.toWriteDTO(this.loggedInPerson()!);
    //       }),
    //       switchMap(() =>
    //         this.peopleService
    //           .updateApiV1PeopleIdPut(
    //             this.loggedInPerson()!.id,
    //             this.editPerson!
    //           )
    //           .pipe(
    //             tap((response) => {
    //               this.snackBar.open(`Information Saved`, 'success');
    //             }),
    //             catchError((err) => {
    //               console.error('Failed to save info:', err);
    //               this.snackBar.open(err.error?.detail || err.message, 'error');
    //               return EMPTY;
    //             })
    //           )
    //       )
    //     )
    //     .subscribe();
    // }
  }

  savePersonField(field: string) {
    if (!this.loggedInPerson()) return;
    this.saveSubject.next(field);
  }

  saveUserField(field: string) {}

  selectTab(tab: string) {
    this.selectedTab = tab;
  }

  hasScopes(scopes: string[]) {
    return this.userHelperService.hasScope(scopes);
  }
}
