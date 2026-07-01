import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { Unsubscribable } from 'standards-components';
import {
  ApiResponseListPeopleResponseDTO,
  ApiResponsePeopleResponseDTO,
  BasicPermissionResponseDTO,
  PeopleResponseDTO,
  UsersService,
} from '../../../api';
import { PeopleService } from '../../../api/api/people.service';
import { BehaviorSubject, map, take, tap } from 'rxjs';
import { UserHelperService } from 'standards-components';
import { response } from 'express';
import { BaseApiParams } from '../../../models/api_request/base';
import { PaginatedResponse } from '../../../models/api_response/paginator';

@Injectable({
  providedIn: 'root',
})
export class PeopleHelperService {
  private peopleService = inject(PeopleService);
  private userService = inject(UsersService);
  private userHelperService = inject(UserHelperService);

  private readonly _allPeople = signal<PaginatedResponse<PeopleResponseDTO>>(
    {} as PaginatedResponse<PeopleResponseDTO>,
  );
  allPeople = computed(() => this._allPeople());
  private readonly _selectedPerson = signal<PeopleResponseDTO | null>(null);
  selectedPerson = computed(() => this._selectedPerson());

  constructor() {}

  loadPeople(refresh: boolean = false, params?: BaseApiParams) {
    return this.peopleService
      .listAllApiV1PeopleGet(
        params?.page,
        params?.perPage,
        params?.includeInactive,
        params?.search,
        params?.sortOrderField,
        params?.sortOrderDirection,
      )
      .pipe(
        take(1),
        tap((response) => {
          this._allPeople.set({
            items: response.data,
            total: response.metadata?.pagination.total_records ?? 0,
            page: response.metadata?.pagination.page ?? params?.page ?? 1,
            perPage:
              response.metadata?.pagination.per_page ?? params?.perPage ?? 10,
            totalPageCount: Math.ceil(
              (response.metadata?.pagination.total_records ?? 0) /
                (response.metadata?.pagination.per_page ??
                  params?.perPage ??
                  10),
            ),
            _loading: false,
            _filters: response.metadata?.filters ?? {},
            _sortBy: response.metadata?.sort_order ?? {},
          });
        }),
      );
  }

  loadPersonByIdFromApi(id: string) {
    return this.peopleService.getByIdApiV1PeopleIdGet(id).pipe(
      take(1),
      tap((response) => {
        this._selectedPerson.set(response.data);
      }),
      map((response) => response.data),
    );
  }

  loadPersonByUserIdFromApi(id: string) {
    return this.peopleService.getUserPersonApiV1PeopleUserIdPersonGet(id).pipe(
      take(1),
      tap((response) => {
        this._selectedPerson.set(response.data);
      }),
    );
  }

  selectPerson(person: PeopleResponseDTO) {
    this._selectedPerson.set(person);
  }

  clearPerson() {
    this._selectedPerson.set(null);
  }

  getFullName(person: PeopleResponseDTO) {
    return `${person.first_name} ${person.last_name}`;
  }

  openPersonForm() {}
}
