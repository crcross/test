import { Component, computed, inject, OnInit } from '@angular/core';
import { take, debounceTime, tap, catchError, EMPTY } from 'rxjs';
import {
  GroupsService,
  GroupResponseDTO,
  ApiResponse,
  GroupWriteDTO,
  BasicPermissionResponseDTO,
} from '../../../../api';
import { FieldType } from 'standards-components';
import { GroupMapper } from '../../../../models/mapping/group.mapper';
import { DynamicFormService } from 'standards-components';
import { SnackbarHelperService } from 'standards-components';
import { UserHelperService } from 'standards-components';
import { NgFor, NgIf } from '@angular/common';
import { HasScopeDirective } from 'standards-components';
import { SearchBarComponent } from 'standards-components';
import { PaginatorComponent } from 'standards-components';
import { SortOrderComponent } from 'standards-components';
import { AdminScopesComponent } from './admin-scopes/admin-scopes.component';
import { AdminRolesComponent } from './admin-roles/admin-roles.component';

@Component({
  selector: 'app-admin-security',
  templateUrl: './admin-security.component.html',
  styleUrls: ['./admin-security.component.css'],
  imports: [HasScopeDirective, AdminScopesComponent, AdminRolesComponent],
})
export class AdminSecurityComponent implements OnInit {
  constructor() {}
  ngOnInit() {}
}
