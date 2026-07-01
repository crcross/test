import { Component, inject, OnInit } from '@angular/core';
import { UserDetailFormComponent } from '../../../../components/function/user-detail-form/user-detail-form.component';
import { ActivatedRoute } from '@angular/router';
import { UserHelperService } from 'standards-components';
import {
  catchError,
  debounceTime,
  EMPTY,
  filter,
  map,
  of,
  Subject,
  switchMap,
  take,
  takeUntil,
  tap,
} from 'rxjs';
import { Unsubscribable } from 'standards-components';
import { NgClass, NgIf } from '@angular/common';
// import { EmployeeResponseDTO, PeopleWriteDTO, UserWriteDTO } from '../../../../api';
import { PeopleWriteDTO, UserWriteDTO } from '../../../../api';
// import { EmployeeHelperService } from '../../../../services/base/people/employee-helper.service';
// import { EmployeeDetailFormComponent } from '../../../../components/function/employee-detail-form/employee-detail-form.component';
import { PeopleDetailFormComponent } from '../../../../components/function/people-detail-form/people-detail-form.component';
import { FormsModule } from '@angular/forms';
import { PeopleHelperService } from '../../../../services/base/people/people-helper.service';
import { SnackbarHelperService } from 'standards-components';
import { PeopleMapper } from '../../../../models/mapping/people/people.mapper';
import { PeopleService } from '../../../../api/api/people.service';
import { AutofocusDirective } from '../../../../services/function/autofocus.service';
import { SnackbarComponent } from 'standards-components';
import { UserMapper } from '../../../../models/mapping/user.mapper';
import { UsersService } from '../../../../api';

@Component({
  selector: 'app-admin-user-detail',
  templateUrl: './admin-user-detail.component.html',
  styleUrls: ['./admin-user-detail.component.css'],
  imports: [
    UserDetailFormComponent,
    NgIf,
    // EmployeeDetailFormComponent,
    PeopleDetailFormComponent,
    NgClass,
    FormsModule,
    AutofocusDirective,
  ],
})
export class AdminUserDetailComponent extends Unsubscribable implements OnInit {
  private route = inject(ActivatedRoute);
  private peopleService = inject(PeopleService);
  private userService = inject(UsersService);

  private userHelperService = inject(UserHelperService);
  // private employeeHelperService = inject(EmployeeHelperService);

  private peopleHelperService = inject(PeopleHelperService);
  private snackBar = inject(SnackbarHelperService);

  selectedUser = this.userHelperService.selectedUser;
  selectedPerson = this.peopleHelperService.selectedPerson;
  // selectedEmployee = this.employeeHelperService.selectedEmployee;
  selectedTab: string = '';

  editPerson: PeopleWriteDTO | null = null;
  editUser: UserWriteDTO | null = null;
  editField: string | null = '';

  private savePersonSubject = new Subject<string>();
  private saveUserSubject = new Subject<string>();

  ngOnInit() {
    this.loadSelectedUserFromUrl();
    // this.employeeHelperService
    //   .loadAllEmployeesFromApi()
    //   .pipe(take(1))
    //   .subscribe();
    // this.employeeHelperService
    //   .loadDepartmentsFromApi()
    //   .pipe(take(1))
    //   .subscribe();
    // // this.employeeHelperService.loadRolesFromApi().pipe(take(1)).subscribe();
    this.selectedTab = 'user';
    // console.log('Selected User:', this.selectedUser());

    this.savePersonSubject
      .pipe(
        debounceTime(250),
        takeUntil(this.destroy$),
        filter(() => !!this.selectedPerson()),
        tap(() => {
          this.editField = null;
          this.editPerson = PeopleMapper.toWriteDTO(this.selectedPerson()!);
        }),
        switchMap(() =>
          this.peopleService
            .updateApiV1PeopleIdPut(
              this.selectedPerson()!.id!,
              this.editPerson!,
            )
            .pipe(
              tap((response) => {
                // // console.log('Updated User:', updatedUser);
                const updatedPerson = response.data;
                this.peopleHelperService.selectPerson(updatedPerson);
                this.snackBar.open(`Information Saved`, 'success');
              }),
              catchError((err) => {
                console.error('Failed to save info:', err);
                this.snackBar.open(err.error?.detail || err.message, 'error');
                return EMPTY;
              }),
            ),
        ),
      )
      .subscribe();

    this.saveUserSubject
      .pipe(
        debounceTime(250),
        takeUntil(this.destroy$),
        filter(() => !!this.selectedUser()),
        tap(() => {
          this.editUser = UserMapper.toWriteDTO(this.selectedUser()!);
        }),
        switchMap(() =>
          this.userService
            .updateApiV1UsersIdPut(
              this.selectedUser()!.id!,
              this.editUser!,
            )
            .pipe(
              tap(() => {
                this.snackBar.open(`User Saved`, 'success');
              }),
              catchError((err) => {
                console.error('Failed to save user:', err);
                const message = err.error?.detail || err.message;
                this.snackBar.open(message, 'error');
                return EMPTY;
              }),
            ),
        ),
      )
      .subscribe();
  }

  saveField(field: string) {
    const userFields = ['username', 'email_address'];
    const personFields = [
      'first_name',
      'middle_name',
      'last_name',
      'email_address',
    ];

    if (userFields.includes(field)) {
      this.saveUserField(field);
    }
    if (personFields.includes(field)) {
      this.savePersonField(field);
    }
  }

  savePersonField(field: string) {
    if (!this.selectedPerson()) return;
    this.savePersonSubject.next(field);
  }

  saveUserField(field: string) {
    if (!this.selectedUser()) return;
    this.saveUserSubject.next(field);
  }

  loadSelectedUserFromUrl() {
    this.route.paramMap
      .pipe(
        takeUntil(this.destroy$),
        map((params) => params.get('id')),
        switchMap((id) => {
          if (id) {
            const user = this.selectedUser();
            if (user && user.id === id) {
              return of(user);
            }
            return this.userHelperService.loadUserById(id);
          }
          return EMPTY;
        }),
      )
      .subscribe({
        next: (u) => {
          console.log('Inside loadSelectedUserFromUrl:', u);
          this.userHelperService.setSelectedUser(u);
          this.peopleHelperService
            .loadPersonByUserIdFromApi(u.id)
            .pipe(take(1))
            .subscribe();
          // this.employeeHelperService.loadSelectedEmployeeByUserFromApi(u.id).pipe(take(1)).subscribe();
        },
      });
  }

  selectTab(tab: string) {
    this.selectedTab = tab;
  }
}
