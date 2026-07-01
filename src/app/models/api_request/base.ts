export interface PaginationParams {
  page?: number;
  perPage?: number;
}

export interface SortParams {
  sortOrderField?: string;
  sortOrderDirection?: 'asc' | 'desc';
}

export interface ItemFilter {
  key: string;
  label: string;
  entity?: string;
  values: any[];
}

export interface AppliedFilter {
  key: string;
  entity?: string;
  values: string[];
}

export interface BaseFilterParams {
  includeInactive?: boolean;
  search?: string;
}

// Complete API params for each endpoint
export interface BaseApiParams
  extends PaginationParams, SortParams, BaseFilterParams {}

// Generic params builder
export type ApiParams<T = {}> = BaseApiParams & T;
