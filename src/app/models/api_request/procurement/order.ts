import { BaseApiParams, BaseFilterParams } from '../base';

export interface OrderFilterParams extends BaseFilterParams {
  orderStartDate?: string;
  orderEndDate?: string;
  deliveryStartDate?: string;
  deliveryEndDate?: string;
}

export interface OrderApiParams extends BaseApiParams, OrderFilterParams {}
