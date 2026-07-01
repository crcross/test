import { Component, inject, OnInit } from '@angular/core';
import { PaginatorComponent } from 'standards-components';
import { UserHelperService } from 'standards-components';
import { BasicPermissionResponseDTO } from '../../../../../api';
import { SortOrderComponent } from 'standards-components';
import { take } from 'rxjs';
import { SearchBarComponent } from 'standards-components';
import { BaseApiParams } from '../../../../../models/api_request/base';

@Component({
  selector: 'app-admin-scopes',
  templateUrl: './admin-scopes.component.html',
  styleUrls: ['./admin-scopes.component.css'],
  imports: [PaginatorComponent],
})
export class AdminScopesComponent implements OnInit {
  private userHelperService = inject(UserHelperService);
  scopes = this.userHelperService.scopes;

  ngOnInit() {
    if (!this.scopes() || this.scopes().items.length === 0) {
      this.userHelperService
        .loadPermissions()
        .pipe(take(1))
        .subscribe({
          error: (err) => console.error(err),
        });
    }
  }

  getGroupedScopes(
    scopes: BasicPermissionResponseDTO[],
  ): { name: string; scopes: BasicPermissionResponseDTO[] }[] {
    const grouped = scopes.reduce(
      (acc, scope) => {
        const category = scope.category || 'Uncategorized';
        if (!acc[category]) {
          acc[category] = [];
        }
        acc[category].push(scope);
        return acc;
      },
      {} as Record<string, BasicPermissionResponseDTO[]>,
    );

    return Object.keys(grouped)
      .sort()
      .map((category) => ({
        name: category,
        scopes: grouped[category],
      }));
  }

  onPageChange(pageNumber: number) {
    const params = {} as BaseApiParams;
    this.userHelperService
      .loadPermissions(true, { ...params, page: pageNumber })
      .pipe(take(1))
      .subscribe();
  }

  onSearchChange(searchText: string) {
    const params = {} as BaseApiParams;
    this.userHelperService
      .loadPermissions(true, { ...params, search: searchText })
      .pipe(take(1))
      .subscribe();
  }
}
