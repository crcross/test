export * from './auth.service';
import { AuthService } from './auth.service';
export * from './groups.service';
import { GroupsService } from './groups.service';
export * from './health.service';
import { HealthService } from './health.service';
export * from './people.service';
import { PeopleService } from './people.service';
export * from './permissions.service';
import { PermissionsService } from './permissions.service';
export * from './users.service';
import { UsersService } from './users.service';
export * from './warehouseItem.service';
import { WarehouseItemService } from './warehouseItem.service';
export const APIS = [
  AuthService,
  GroupsService,
  HealthService,
  PeopleService,
  PermissionsService,
  UsersService,
  WarehouseItemService,
];
