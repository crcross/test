import { Component, inject, OnInit } from '@angular/core';
import { catchError, debounceTime, EMPTY, take, tap } from 'rxjs';
import {
  ApiResponse,
  GroupResponseDTO,
  GroupsService,
  GroupWriteDTO,
} from '../../../../../api';
import { DynamicFormService } from 'standards-components';
import { SnackbarHelperService } from 'standards-components';
import { UserHelperService } from 'standards-components';
import { FieldType } from 'standards-components';
import { GroupMapper } from '../../../../../models/mapping/group.mapper';
import { PaginatorComponent } from 'standards-components';
import { NavItemService } from 'standards-components';
import { LoadingService } from 'standards-components';
import { BaseApiParams } from '../../../../../models/api_request/base';

@Component({
  selector: 'app-admin-roles',
  templateUrl: './admin-roles.component.html',
  styleUrls: ['./admin-roles.component.css'],
  imports: [PaginatorComponent],
})
export class AdminRolesComponent implements OnInit {
  private userHelperService = inject(UserHelperService);
  private snackBar = inject(SnackbarHelperService);
  private formService = inject(DynamicFormService);
  private groupService = inject(GroupsService);
  private navService = inject(NavItemService);
  private loadingService = inject(LoadingService);

  scopes = this.userHelperService.scopes;
  roles = this.userHelperService.roles;
  rolesCount!: number;
  rolesPageCount!: number;

  ngOnInit() {
    this.userHelperService
      .loadGroups()
      .pipe(take(1))
      .subscribe({
        next: () => {},
        error: (err) => console.error(err),
      });
  }

  onPageChange(pageNumber: number) {
    const params = {} as BaseApiParams;
    this.userHelperService
      .loadGroups(true, { ...params, page: pageNumber })
      .pipe(take(1))
      .subscribe();
  }

  onSearchChange(searchText: string) {
    const params = {} as BaseApiParams;
    this.userHelperService
      .loadGroups(true, { ...params, search: searchText })
      .pipe(take(1))
      .subscribe();
  }

  selectGroup(groupId: string) {
    const url = `/admin/security/roles/${groupId}`;
    this.navService.goToUrl(url);
  }

  openGroupForm(group: GroupResponseDTO | null, isNew: boolean) {
    this.loadingService.setLoadingSpinner(true);
    this.userHelperService
      .loadPermissions()
      .pipe(
        take(1),
        tap(() => {
          const permissionsField = {
            key: 'permissions',
            label: 'Permissions',
            type: FieldType.MultiSelect,
            options: this.scopes(),
            defaultSelected: isNew ? [] : group!.permissions,
            required: false,
            onSearch: (params: BaseApiParams) => {
              this.userHelperService
                .loadPermissions(true, params)
                .pipe(
                  take(1),
                  tap(() => {
                    permissionsField.options = this.scopes();
                  }),
                )
                .subscribe();
            },
            onPageChange: (params: BaseApiParams) => {
              console.log('Page changed for permissions', params);
              this.userHelperService
                .loadPermissions(true, params)
                .pipe(
                  take(1),
                  tap(() => {
                    permissionsField.options = this.scopes();
                  }),
                )
                .subscribe();
            },
          };
          const config = {
            title: isNew ? 'New Group' : 'Edit Group',
            dto: group,
            onDelete: (grp: GroupResponseDTO | null) => {
              if (grp) {
                // console.log('Deleting:', grp);
                this.groupService
                  .softDeleteApiV1GroupsSoftIdDelete(grp.id)
                  .pipe(take(1))
                  .subscribe({
                    next: (response: ApiResponse) => {
                      // console.log(response.message);
                    },
                    error: (err) => {
                      console.error(err);
                    },
                  });
              }
            },
            requiredScopes: ['admin'],
            fields: [
              {
                key: 'name',
                label: 'Name',
                type: FieldType.Text,
                required: true,
              },
              {
                key: 'description',
                label: 'Description',
                type: FieldType.TextArea,
              },
              {
                key: 'code',
                label: 'Code',
                type: FieldType.Text,
                required: true,
              },
              permissionsField,
            ],
            cols: 1,
          };

          // console.log(config);

          this.formService.openForm(config).subscribe((result) => {
            // console.log(result);
            if (result && (result as any).deleted) {
              this.snackBar.open('Successfully Deleted!', 'success');
            } else if (result) {
              // console.log('RESULT:', result);
              let editGroup: GroupWriteDTO = GroupMapper.toWriteDTO(result);
              const save$ = isNew
                ? this.groupService.createApiV1GroupsPost(editGroup)
                : this.groupService.updateApiV1GroupsIdPut(
                    group!.id,
                    editGroup,
                  );

              save$
                .pipe(
                  debounceTime(250),
                  tap(() => {
                    this.userHelperService
                      .loadGroups()
                      .pipe(
                        take(1),
                        tap(() => {
                          this.userHelperService
                            .loadPermissions()
                            .pipe(take(1))
                            .subscribe();
                        }),
                      )
                      .subscribe();
                    this.snackBar.open(
                      isNew
                        ? 'Successfully created group!'
                        : 'Successfully updated group!',
                      'success',
                    );
                  }),
                  catchError((err) => {
                    console.error('Failed to save Group:', err);
                    this.snackBar.open(
                      `Failed to save Group: ${err.error.detail}`,
                      'error',
                    );
                    return EMPTY;
                  }),
                )
                .subscribe();
            } else {
              this.userHelperService
                .loadPermissions()
                .pipe(take(1))
                .subscribe();
            }
          });
        }),
      )
      .subscribe({
        next: () => this.loadingService.setLoadingSpinner(false),
      });
  }
}
