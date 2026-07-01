import { Component, inject, Input, OnDestroy, OnInit } from '@angular/core';
import { UserResponseDTO } from '../../../api';
import { GroupResponseDTO } from '../../../api';
import { BasicPermissionResponseDTO } from '../../../api';
import { UserWriteDTO } from '../../../api';
import { UserHelperService } from 'standards-components';
import { UsersService } from '../../../api';
import { FormsModule } from '@angular/forms';
import {
  catchError,
  debounceTime,
  EMPTY,
  filter,
  Subject,
  switchMap,
  take,
  takeUntil,
  tap,
} from 'rxjs';
import { ModalPopupSearchComponent } from 'standards-components';
import { UserMapper } from '../../../models/mapping/user.mapper';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SnackbarComponent } from 'standards-components';
import { CustomToggleComponent } from 'standards-components';
import { HasScopeDirective } from 'standards-components';
import { BaseApiParams } from '../../../models/api_request/base';

@Component({
  selector: 'app-user-detail-form',
  templateUrl: './user-detail-form.component.html',
  imports: [
    FormsModule,
    ModalPopupSearchComponent,
    HasScopeDirective,
    CustomToggleComponent,
  ],
})
export class UserDetailFormComponent implements OnInit, OnDestroy {
  private userService = inject(UsersService);
  private userHelperService = inject(UserHelperService);
  private snackBar: MatSnackBar = inject(MatSnackBar);

  showGroupModal: boolean = false;
  showPermissionModal: boolean = false;

  groups: Array<GroupResponseDTO> | null = null;
  perms: Array<BasicPermissionResponseDTO> | null = null;

  roles = this.userHelperService.roles;
  scopes = this.userHelperService.scopes;

  @Input() selectedUser: UserResponseDTO | null = null;
  editUser: UserWriteDTO | null = null;
  editField: string | null = null;
  _loading: boolean = false;

  private saveSubject = new Subject<string>();
  // private savingField: string | null = null;

  private destroy$ = new Subject<void>();

  ngOnInit(): void {
    this.saveSubject
      .pipe(
        debounceTime(250),
        takeUntil(this.destroy$),
        filter(() => !!this.selectedUser),
        switchMap(() =>
          this.userService
            .updateApiV1UsersIdPut(
              this.selectedUser!.id!,
              UserMapper.toWriteDTO(this.selectedUser!),
            )
            .pipe(
              tap((response) => {
                // // console.log('Updated User:', updatedUser);
                const updatedUser = response.data;

                this.selectedUser = updatedUser;
                this.snackBar.openFromComponent(SnackbarComponent, {
                  data: {
                    message: `User Saved`,
                    type: 'success',
                  },
                  duration: 3000,
                  horizontalPosition: 'center',
                  verticalPosition: 'top',
                });
              }),
              catchError((err) => {
                console.error('Failed to save user:', err);
                this.snackBar.openFromComponent(SnackbarComponent, {
                  data: {
                    message: err.error?.detail || err.message,
                    type: 'error',
                  },
                  duration: 3000,
                  horizontalPosition: 'center',
                  verticalPosition: 'top',
                });
                return EMPTY;
              }),
            ),
        ),
      )
      .subscribe();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get selectedGroupIds(): string[] {
    return this.selectedUser?.groups?.map((g) => g.id!) || [];
  }

  get selectedPermissionIds(): string[] {
    return this.selectedUser?.permissions?.map((p) => p.id!) || [];
  }

  openUserGroups() {
    this._loading = true;
    this.showGroupModal = !this.showGroupModal;
    this.userHelperService
      .loadGroups()
      .pipe(take(1))
      .subscribe({
        next: () => (this._loading = false),
        error: () => (this._loading = false),
      });
  }

  saveUserGroups(groupIds: string[]) {
    if (!this.selectedUser || !this.roles()) return;

    this.selectedUser.groups = this.roles().items.filter((group) =>
      groupIds.includes(group.id!),
    );
    this.saveField('groups');
    this.showGroupModal = false;
  }

  openUserPermissions() {
    this._loading = true;
    this.showPermissionModal = !this.showPermissionModal;
    this.userHelperService
      .loadPermissions()
      .pipe(take(1))
      .subscribe({
        next: () => (this._loading = false),
        error: () => (this._loading = false),
      });
  }

  saveUserPermissions(permissionIds: string[]) {
    if (!this.selectedUser || !this.scopes()) return;

    this.selectedUser.permissions = this.scopes().items.filter((perm) =>
      permissionIds.includes(perm.id!),
    );
    this.saveField('permissions');
    this.showPermissionModal = false;
  }

  paginateUserPermissions(args: {
    page_no: number;
    per_page: number;
    search?: string;
  }) {
    this._loading = true;
    const params = {} as BaseApiParams;
    this.userHelperService
      .loadPermissions(true, {
        ...params,
        page: args.page_no,
        perPage: args.per_page,
        search: args.search,
      })
      .pipe(take(1))
      .subscribe({
        next: () => (this._loading = false),
        error: () => (this._loading = false),
      });
  }

  saveField(field: string) {
    if (!this.selectedUser) return;
    this.saveSubject.next(field);
  }
}
