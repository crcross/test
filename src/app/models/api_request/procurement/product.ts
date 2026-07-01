import { BaseApiParams, BaseFilterParams } from '../base';

export interface ProductFilterParams extends BaseFilterParams {
  mainCategoryCode?: number[];
  categoryCode?: number[];
}

export interface ProductApiParams extends BaseApiParams, ProductFilterParams {}
