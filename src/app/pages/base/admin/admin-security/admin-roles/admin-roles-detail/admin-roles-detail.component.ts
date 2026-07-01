import { Component, computed, inject, OnInit, signal } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize, forkJoin, take } from 'rxjs';
import {
  GroupResponseDTO,
  GroupsService,
  GroupWriteDTO,
} from '../../../../../../api';
import { UserHelperService } from 'standards-components';
import { ModalPopupSearchComponent } from 'standards-components';
import { DatePipe, NgClass } from '@angular/common';
import { group } from 'console';
import { LoadingSpinnerSmallComponent } from 'standards-components';
import { BaseApiParams } from '../../../../../../models/api_request/base';

@Component({
  selector: 'app-admin-roles-detail',
  templateUrl: './admin-roles-detail.component.html',
  styleUrls: ['./admin-roles-detail.component.css'],
  imports: [
    ReactiveFormsModule,
    FormsModule,
    ModalPopupSearchComponent,
    DatePipe,
    NgClass,
    LoadingSpinnerSmallComponent,
  ],
})
export class AdminRolesDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private userHelperService = inject(UserHelperService);
  private roleService = inject(GroupsService);

  allPermissions = this.userHelperService.scopes;
  selectedRole = this.userHelperService.selectedRole;
  selectedRoleScopes = this.userHelperService.selectedRoleScopes;
  selectedRoleScopeIds = computed(() =>
    this.selectedRoleScopes().map((s) => s.id),
  );

  isEditMode = signal(false);
  deleteConfirmation = signal(false);
  showPermissionModal = signal(false);
  _loading = signal(false);

  form!: FormGroup;
  selectedPermissionIds: string[] = [];

  ngOnInit(): void {
    this.initializeForm();
    this.loadGroup();
  }

  private initializeForm(): void {
    this.form = this.fb.group({
      name: ['', Validators.required],
      code: ['', Validators.required],
      description: [''],
    });
  }

  private loadGroup(): void {
    const groupId = this.route.snapshot.paramMap.get('id');
    if (!groupId) {
      this.navigateBack();
      return;
    }

    this._loading.set(true);

    forkJoin({
      loadSelectedRole: this.userHelperService.loadGroupById(groupId),
      loadSelectedRoleScopes:
        this.userHelperService.loadGroupPermissions(groupId),
    })
      .pipe(
        take(1),
        finalize(() => {
          this._loading.set(false);
        }),
      )
      .subscribe();
  }

  private populateForm(group: GroupResponseDTO): void {
    this.form.patchValue({
      name: group.name,
      code: group.code,
      description: group.description,
    });
  }

  toggleEditMode(): void {
    this.deleteConfirmation.set(false);
    if (this.isEditMode()) {
      this.populateForm(this.selectedRole()!);
    }
    this.isEditMode.set(!this.isEditMode());
  }

  toggleDeleteConfirm() {
    this.deleteConfirmation.update((v) => !v);
  }

  onDelete() {
    this._loading.set(true);
    const groupId = this.selectedRole()?.id;
    if (!groupId) return;
    this.roleService
      .softDeleteApiV1GroupsSoftIdDelete(groupId)
      .pipe(take(1))
      .subscribe({
        next: () => {
          this._loading.set(false);
          this.navigateBack();
        },
        error: () => {
          this._loading.set(false);
        },
      });
  }

  openPermissionModal(): void {
    // Load permissions with preselected ones first
    const params = {} as BaseApiParams;
    this.userHelperService
      .loadPermissions(true, params)
      .pipe(take(1))
      .subscribe();
    this.showPermissionModal.set(true);
  }

  // loadPermissions(
  //   perPage: number = 10,
  //   pageNumber: number = 1,
  //   search: string = '',
  //   prioritizeSelected: boolean = false
  // ): void {
  //   this._loading.set(true);

  //   // If we need to prioritize selected items, we'll fetch them separately
  //   if (prioritizeSelected && this.selectedPermissionIds.length > 0) {
  //     this.permissionService
  //       .getPermissionsByIds(this.selectedPermissionIds)
  //       .pipe(take(1))
  //       .subscribe({
  //         next: (selectedPerms) => {
  //           // Then fetch the regular paginated list
  //           this.fetchRegularPermissions(
  //             perPage,
  //             pageNumber,
  //             search,
  //             selectedPerms
  //           );
  //         },
  //         error: () => {
  //           this._loading.set(false);
  //         },
  //       });
  //   } else {
  //     this.fetchRegularPermissions(perPage, pageNumber, search, []);
  //   }
  // }

  // private fetchRegularPermissions(
  //   perPage: number,
  //   pageNumber: number,
  //   search: string,
  //   selectedPerms: BasicPermissionResponseDTO[]
  // ): void {
  //   this.permissionService
  //     .getPermissions(perPage, pageNumber, search)
  //     .pipe(take(1))
  //     .subscribe({
  //       next: (response) => {
  //         // Filter out duplicates if selected items are already in the response
  //         const selectedIds = new Set(selectedPerms.map((p) => p.id));
  //         const filteredItems = response.items.filter(
  //           (p) => !selectedIds.has(p.id)
  //         );

  //         // Combine selected items first, then other items
  //         this.allPermissions.set({
  //           ...response,
  //           items: [...selectedPerms, ...filteredItems],
  //         });
  //         this._loading.set(false);
  //       },
  //       error: () => {
  //         this._loading.set(false);
  //       },
  //     });
  // }

  paginatePermissions(args: {
    page_no: number;
    per_page: number;
    search?: string;
  }): void {
    const params = {} as BaseApiParams;
    this.userHelperService
      .loadPermissions(true, {
        ...params,
        page: args.page_no,
        perPage: args.per_page,
        search: args.search,
      })
      .pipe(take(1))
      .subscribe();
  }

  savePermissions(permissionIds: string[]): void {
    this._loading.set(true);
    const groupId = this.selectedRole()?.id;

    if (!groupId) return;

    const updatedGroup: GroupWriteDTO = {
      name: this.selectedRole()?.name ?? '',
      code: this.selectedRole()?.code ?? '',
      description: this.selectedRole()?.description ?? '',
      permissions: permissionIds,
    };

    this.roleService
      .updateApiV1GroupsIdPut(groupId, updatedGroup)
      .pipe(take(1))
      .subscribe({
        next: () => {
          this.selectedPermissionIds = permissionIds;
          this.showPermissionModal.set(false);
          this.loadGroup();
          this._loading.set(false);
        },
        error: () => {
          this._loading.set(false);
        },
      });
  }

  onSave(): void {
    if (this.form.invalid) return;

    this._loading.set(true);
    const groupId = this.selectedRole()?.id;

    if (!groupId) return;

    this.roleService
      .updateApiV1GroupsIdPut(groupId, this.form.value)
      .pipe(take(1))
      .subscribe({
        next: () => {
          this.loadGroup();
          this.isEditMode.set(false);
          this._loading.set(false);
        },
        error: () => {
          this._loading.set(false);
        },
      });
  }

  removePermission(permissionId: string): void {
    const groupId = this.selectedRole()?.id;
    if (!groupId) return;

    this.roleService
      .deletePermissionFromGroupApiV1GroupsGroupIdPermissionsDelete(groupId, [
        permissionId,
      ])
      .pipe(take(1))
      .subscribe({
        next: () => {
          this.loadGroup();
          this.isEditMode.set(false);
          this._loading.set(false);
        },
        error: () => {
          this._loading.set(false);
        },
      });
  }

  navigateBack(): void {
    this.router.navigate(['/admin/security']);
  }
}
