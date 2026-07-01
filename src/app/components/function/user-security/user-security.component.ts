import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { HasScopeDirective } from 'standards-components';
import { UserHelperService } from 'standards-components';
import { Unsubscribable } from 'standards-components';
import {
  ApiResponse,
  GroupResponseDTO,
  GroupsService,
  GroupWriteDTO,
} from '../../../api';
import {
  catchError,
  debounceTime,
  EMPTY,
  Observable,
  take,
  takeUntil,
  tap,
} from 'rxjs';
import { MatDialog } from '@angular/material/dialog';
import { DynamicFormComponent } from '../../dynamic-form/dynamic-form.component';
import { FieldType } from '../../dynamic-form/models/field-type.enum';
import { SnackbarComponent } from 'standards-components';
import { MatSnackBar } from '@angular/material/snack-bar';
import { DynamicFormService } from '../../../services/function/dynamic-form.service';
import { GroupMapper } from '../../../models/mapping/group.mapper';
import { SnackbarHelperService } from 'standards-components';

@Component({
  selector: 'app-user-security',
  templateUrl: './user-security.component.html',
  imports: [NgIf, NgFor, HasScopeDirective],
})
export class UserSecurityComponent extends Unsubscribable implements OnInit {
  private userHelperService = inject(UserHelperService);
  private snackBar = inject(SnackbarHelperService);
  private formService = inject(DynamicFormService);
  private groupService = inject(GroupsService);

  roles = this.userHelperService.roles;
  scopes = this.userHelperService.scopes;

  ngOnInit() {}

  openGroupForm(group: GroupResponseDTO | null, isNew: boolean) {
    // console.log(isNew);
    const config = {
      title: isNew ? 'New Group' : 'Edit Group',
      dto: group,
      onDelete: (grp: GroupResponseDTO | null) => {
        if (grp) {
          // console.log('Deleting:', grp);
          this.groupService
            .hardDeleteApiV1GroupsIdDelete(grp.id)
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
      fields: [
        { key: 'name', label: 'Name', type: FieldType.Text, required: true },
        { key: 'description', label: 'Description', type: FieldType.TextArea },
        { key: 'code', label: 'Code', type: FieldType.Text, required: true },
        {
          key: 'permissions',
          label: 'Permissions',
          type: FieldType.MultiSelect,
          options: this.scopes(),
          required: false,
        },
      ],
      cols: 1,
    };

    // console.log(config);

    this.formService.openForm(config).subscribe((result) => {
      // console.log(result);
      if (result && (result as any).deleted) {
        this.snackBar.open('Successfully Deleted!', 'success');
      } else if (result) {
        let editGroup: GroupWriteDTO = GroupMapper.toWriteDTO(result);
        const save$ = isNew
          ? this.groupService.createApiV1GroupsPost(editGroup)
          : this.groupService.updateApiV1GroupsIdPut(group!.id!, editGroup);

        save$
          .pipe(
            debounceTime(250),
            tap(() => {
              this.userHelperService.loadGroups();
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
        // console.log('Form cancelled');
      }
    });
  }
}
