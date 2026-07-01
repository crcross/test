import { InjectionToken, Injector } from '@angular/core';
import { Observable } from 'rxjs';
import { WarehouseItemService } from '../api';

// 1. Define the possible keys
export type OfflineActionKey = 'CREATE_WAREHOUSE_ITEM' | 'UPDATE_INVENTORY';

// 2. Define the structure of the registry
export type ActionRegistry = Record<
  OfflineActionKey,
  (injector: Injector, data: any) => Observable<any>
>;

// 3. The Actual Mapping
export const OFFLINE_ACTION_MAP: ActionRegistry = {
  CREATE_WAREHOUSE_ITEM: (injector, data) => {
    const service = injector.get(WarehouseItemService);
    return service.createApiV1WarehouseItemPost(data);
  },
  UPDATE_INVENTORY: (injector, data) => {
    const service = injector.get(WarehouseItemService); // or whatever service handles this
    return service.updateApiV1WarehouseItemIdPut(data.id, data);
  },
};
