import { BaseApiParams, BaseFilterParams } from '../base';

export interface UserFilterParams extends BaseFilterParams {
  emailAddress?: string;
  groups?: string[];
  permissions?: string[];
}

export interface UserApiParams extends BaseApiParams, UserFilterParams {}
