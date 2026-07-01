import { Component, computed, inject, OnInit } from '@angular/core';
import { UserHelperService } from 'standards-components';
import {
  ApiResponseUserResponseDTO,
  SortOrderDirection,
  UserResponseDTO,
  UserWriteDTO,
} from '../../../api';
import { UserMapper } from '../../../models/mapping/user.mapper';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin, take } from 'rxjs';
// import { EmployeeHelperService } from '../../../services/base/people/employee-helper.service';
import { PeopleHelperService } from '../../../services/base/people/people-helper.service';
import { PaginatorComponent } from 'standards-components';
import { UsersService } from '../../../api';
import { FilterItem, SearchBarComponent } from 'standards-components';
import { UserApiParams } from '../../../models/api_request/auth/user';

@Component({
  selector: 'app-users-list',
  templateUrl: './users-list.component.html',
  styleUrls: ['./users-list.component.css'],
  imports: [FormsModule, PaginatorComponent, SearchBarComponent],
})
export class UsersListComponent implements OnInit {
  private userHelperService = inject(UserHelperService);
  // private employeeHelperService = inject(EmployeeHelperService);
  private peopleHelperService = inject(PeopleHelperService);

  private userService = inject(UsersService);
  private router = inject(Router);

  users = this.userHelperService.users;
  roles = this.userHelperService.roles;
  scopes = this.userHelperService.scopes;

  editUsersField: string | null = null;
  selectedUser: UserResponseDTO | undefined = undefined;

  /************  Api Parameters **************/
  apiParams: UserApiParams = {} as UserApiParams;

  //Pagination
  pageNumber: number = 1;
  perPage: number = 10;

  //Filtering
  search?: string;
  includeInactive: boolean = false;
  groupId?: string[];
  permissionId?: string[];

  filters?: Record<string, string[]>;

  //Sort Order
  sortByField?: string;
  sortByDirection?: SortOrderDirection;

  /*   
  key: string; // combo of entity and primary key field for uniqueness
  title: string; // title of filter
  field_label_key: string; // key for loop to use for displaying the records
  field_label: string; // label for each record for displaying selected filters
  value_key: string; // key for selecting the id of record
  values: any[]; // list of values
  searchData?: (searchQuery: string) => void;
 */

  userFilters = computed(() => {
    return [
      {
        key: 'user_group_id',
        title: 'Groups',
        field_label_key: 'name',
        field_label: 'Group',
        value_key: 'id',
        values: this.roles().items,
        searchData: (searchQuery: string) => {
          const params = {} as UserApiParams;
          this.userHelperService
            .loadGroups(true, { ...params, search: searchQuery })
            .pipe(take(1))
            .subscribe();
        },
      },
      {
        key: 'user_permission_id',
        title: 'Permissions',
        field_label_key: 'name',
        field_label: 'Permission',
        value_key: 'id',
        values: this.scopes().items,
        searchData: (searchQuery: string) => {
          const params = {} as UserApiParams;
          this.userHelperService
            .loadPermissions(true, { ...params, search: searchQuery })
            .pipe(take(1))
            .subscribe();
        },
      },
    ];
  });

  ngOnInit() {
    this.loadAll();
  }

  loadAll() {
    forkJoin({
      users: this.userHelperService.loadUsers(true),
      roles: this.userHelperService.loadGroups(true),
      scopes: this.userHelperService.loadPermissions(true),
    })
      .pipe(take(1))
      .subscribe();
  }

  loadUsers() {
    console.log(this.apiParams);
    this.userHelperService
      .loadUsers(true, this.apiParams)
      .pipe(take(1))
      .subscribe();
  }

  getFullName(user: UserResponseDTO): string {
    return 'There isnt anything fetching usernames yet here';
    // return [
    //   user.person_record!.first_name,
    //   user.person_record?.middle_name ?? '',
    //   user.person_record!.last_name,
    // ]
    //   .filter(Boolean)
    //   .join(' ');
  }

  onSearch(searchQuery: string) {
    this.search = searchQuery;
    const currentParams = this.apiParams;
    this.apiParams = {
      ...currentParams,
      search: searchQuery,
    };
    this.loadUsers();
  }

  onFilter(filters: Record<string, any[]>) {
    this.pageNumber = 1;
    this.groupId = filters['user_group_id'] ?? [];
    this.permissionId = filters['user_permission_id'] ?? [];

    const currentParams = this.apiParams;
    this.apiParams = {
      ...currentParams,
      groups: this.groupId,
      permissions: this.permissionId,
    };
    this.loadUsers();
  }

  onPerPageChange(perPage: number) {
    this.perPage = perPage;
    const currentParams = this.apiParams;
    this.apiParams = {
      ...currentParams,
      perPage: perPage,
    };
    this.loadUsers();
  }

  onRefresh() {}

  saveUser(user: UserResponseDTO) {
    let editUser: UserWriteDTO = UserMapper.toWriteDTO(user);
    this.editUsersField = null;
    this.userService.updateApiV1UsersIdPut(user.id!, editUser).subscribe({
      next: (response: ApiResponseUserResponseDTO) => {
        // TODO: Change to update the record in signal users
        this.userHelperService.loadUsers();
      },
      error: (err) => {
        console.error(err);
      },
    });
  }

  openUserProfile(user: UserResponseDTO) {
    this.selectedUser = user;
    this.userHelperService.setSelectedUser(user);
    this.peopleHelperService
      .loadPersonByUserIdFromApi(user.id)
      .pipe(take(1))
      .subscribe();
    // this.employeeHelperService
    //   .loadSelectedEmployeeByUserFromApi(user.id)
    //   .pipe(take(1))
    //   .subscribe();
    this.router.navigate(['/admin/users', user.id]);
  }

  openUserForm(user: UserResponseDTO | null, isNew: boolean) {
    this.userHelperService.openUserForm(user, isNew);
  }
}
