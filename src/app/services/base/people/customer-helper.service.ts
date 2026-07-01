import {
  computed,
  effect,
  inject,
  Injectable,
  IterableDiffers,
  signal,
} from '@angular/core';
import { Validators } from '@angular/forms';
import {
  debounceTime,
  take,
  Observable,
  tap,
  map,
  catchError,
  throwError,
  finalize,
  EMPTY,
} from 'rxjs';
import {
  CustomerResponseDTO,
  ApiResponseListCustomerResponseDTO,
  ApiResponseCustomerResponseDTO,
} from '../../../api';
import { CustomersService } from '../../../api';
import { FieldType } from 'standards-components';
import { DynamicFormService } from 'standards-components';
import { LoadingService } from 'standards-components';
import { PaginatorService } from '../../function/paginator.service';
import { SnackbarHelperService } from 'standards-components';
import { PaginatedResponse } from '../../../models/api_response/paginator';
import { BaseApiParams } from '../../../models/api_request/base';

@Injectable({
  providedIn: 'root',
})
export class CustomerHelperService {
  private customerService = inject(CustomersService);
  private loadingService = inject(LoadingService);
  private formService = inject(DynamicFormService);
  private snackbarService = inject(SnackbarHelperService);
  private paginatorService = inject(PaginatorService);

  private readonly _customers = signal<PaginatedResponse<CustomerResponseDTO>>({
    items: [],
    total: 0,
    page: 0,
    perPage: 0,
    totalPageCount: 0,
  });
  customers = computed(() => this._customers());

  private readonly _selectedCustomer = signal<CustomerResponseDTO | null>(null);
  selectedCustomer = computed(() => this._selectedCustomer());

  private initialized = false;

  private readonly _paginator = effect(() => {
    this.paginatorService.pageChanged();

    if (this.initialized) {
      this.getCustomers().pipe(debounceTime(250), take(1)).subscribe();
    }
    this.initialized = true;
  });

  getCustomers(params?: BaseApiParams): Observable<Array<CustomerResponseDTO>> {
    this.loadingService.setLoadingSpinner(true);
    return this.customerService
      .listAllApiV1CustomersGet(
        params?.page,
        params?.perPage,
        params?.includeInactive,
        params?.search,
        params?.sortOrderField,
        params?.sortOrderDirection,
      )
      .pipe(
        take(1),
        tap((response: ApiResponseListCustomerResponseDTO) => {
          this._customers.set({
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
        map((response) => response.data),
        catchError((err) => {
          console.error('Error fetching customers:', err);
          this._customers.set({} as PaginatedResponse<CustomerResponseDTO>);
          this.paginatorService.setTotalRecordCount(0);
          return throwError(() => err);
        }),
        finalize(() => this.loadingService.setLoadingSpinner(false)),
      );
  }

  getCustomerById(customer_id: string): Observable<CustomerResponseDTO> {
    return this.customerService.getByIdApiV1CustomersIdGet(customer_id).pipe(
      take(1),
      tap((response: ApiResponseCustomerResponseDTO) => {
        this.setSelectedCustomer(response.data);
      }),
      map((response) => response.data),
      catchError((err) => {
        console.error('Error fetching customer:', err);
        this.setSelectedCustomer(null);
        return throwError(() => err);
      }),
      finalize(() => this.loadingService.setLoadingSpinner(false)),
    );
  }

  setSelectedCustomer(customer: CustomerResponseDTO | null) {
    this._selectedCustomer.set(customer);
  }

  clearAll() {
    this._customers.set({} as PaginatedResponse<CustomerResponseDTO>);
    this._selectedCustomer.set(null);
  }

  softDeleteCustomerFromApi(customer: CustomerResponseDTO) {
    this.loadingService.setLoadingSpinner(true);
    return this.customerService
      .softDeleteApiV1CustomersSoftIdDelete(customer.id)
      .pipe(
        take(1),
        tap(() => {
          this.getCustomers().pipe(take(1)).subscribe();
        }),
        map((response) => response.data),
        catchError((err) => {
          console.error('Error deleting customer:', err);
          return throwError(() => err);
        }),
        finalize(() => this.loadingService.setLoadingSpinner(false)),
      );
  }

  openCustomerForm(customer: CustomerResponseDTO | null, isNew: boolean) {
    const config = {
      title: isNew ? 'New Customer' : `Editing ${customer?.name || 'Customer'}`,
      dto: customer,
      onDelete: isNew
        ? undefined
        : (cust: CustomerResponseDTO | null) => {
            if (cust) {
              this.softDeleteCustomerFromApi(cust).pipe(take(1)).subscribe();
            }
          },
      fields: [
        {
          key: 'source_id',
          label: 'Source Id (Canopy)',
          type: FieldType.Text,
          required: false,
        },
        {
          key: 'code',
          label: 'Customer Code',
          type: FieldType.Text,
          required: true,
        },
        {
          key: 'trading_partner_code',
          label: 'Trading Partner Code',
          type: FieldType.Text,
          required: true,
          validators: [Validators.minLength(2)],
        },
        {
          key: 'name',
          label: 'Customer Name',
          type: FieldType.Text,
          required: true,
        },
        {
          key: 'contact_email',
          label: 'Contact Email Address',
          type: FieldType.Text,
          required: true,
        },
        {
          key: 'contact_phone_number',
          label: 'Contact Phone Number',
          type: FieldType.Text,
          required: false,
        },
        {
          key: 'shipping_address',
          label: 'Shipping Street Address',
          type: FieldType.Text,
          required: false,
        },
        {
          key: 'shipping_city',
          label: 'Shipping City',
          type: FieldType.Text,
          required: false,
        },
        {
          key: 'shipping_state',
          label: 'Shipping State',
          type: FieldType.Text,
          required: false,
        },
        {
          key: 'shipping_postal_code',
          label: 'Shipping Zipcode',
          type: FieldType.Text,
          required: false,
        },
      ],
      cols: 2,
    };

    return this.formService.openForm(config).subscribe((result) => {
      if (result && (result as any).deleted) {
        this.snackbarService.open(
          `${customer!.name} deleted succesfully!`,
          'success',
        );
      } else if (result) {
        const save$ = isNew
          ? this.customerService.createApiV1CustomersPost(result)
          : this.customerService.updateApiV1CustomersIdPut(
              customer!.id,
              result,
            );

        save$.pipe(debounceTime(250), take(1)).subscribe({
          next: (response) => {
            const msg = response.data.name
              ? `Saved ${response.data.name} successfully`
              : 'Success!';
            this.getCustomers().pipe(take(1)).subscribe();
            this.snackbarService.open(msg, 'success');
          },
          error: (err) => {
            const errMsg = err.error.detail
              ? `Failed to save ${result.name}: ${err.error.detail}`
              : 'Unknown Error';
            this.snackbarService.open(errMsg, 'error');
            return EMPTY;
          },
        });
      } else {
        this.snackbarService.open(
          isNew
            ? 'Customer creation cancelled'
            : `Editing ${customer?.name ?? 'customer'} cancelled`,
          'info',
        );
      }
    });
  }
}
