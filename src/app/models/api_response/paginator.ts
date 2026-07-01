export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  perPage: number;
  totalPageCount: number;
  _columns?: string[];
  _loading?: boolean;
  _filters?: any;
  _sortBy?: any;
}
