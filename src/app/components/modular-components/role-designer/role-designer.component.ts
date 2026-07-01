/* eslint-disable @typescript-eslint/consistent-indexed-object-style */
import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnInit,
  inject,
  OnDestroy,
  Optional,
  Inject,
  signal,
  WritableSignal,
} from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  catchError,
  debounceTime,
  map,
  Observable,
  of,
  Subject,
  Subscription,
  take,
  takeUntil,
} from 'rxjs';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogRef,
} from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { RolesService } from '../../../api/Services/RolesService';
import { ClaimsService } from '../../../api/Services/ClaimsService';
import {
  HotNest,
  HotNesterizerComponent,
} from '../hot-nesterizer/hot-nesterizer.component';
import { HotFormListItem } from '../hot-form/hot-form.component';
import { MatModule } from '../../../modules/shared/material.module';
import { MatCheckboxChange } from '@angular/material/checkbox';
import { KeyValuePipe } from '@angular/common';
import { ApplicationRole } from '../../../api/Models/Models/ApplicationRole';

@Component({
  selector: 'app-role-designer',
  templateUrl: './role-designer.component.html',
  styleUrls: ['./role-designer.component.css'],
  imports: [HotNesterizerComponent, MatModule, KeyValuePipe],
})
export class RoleDesignerComponent implements OnInit, OnDestroy {
  dialogRef = inject<MatDialogRef<any>>(MatDialogRef, { optional: true })!;
  data = inject(MAT_DIALOG_DATA, { optional: true })!;
  @Input() tableView = true;

  isNew = signal(false);
  list = signal<Observable<ApplicationRole[]>>(of([]));
  @Input() nestCount = 0;
  hotNest!: HotNest;
  allClaims: any[] = [];
  groupedClaims: GroupedClaims = {};
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private _snackBar = inject(MatSnackBar);
  private unsubscribe = new Subject<void>();
  private roleService = inject(RolesService);
  private claimService = inject(ClaimsService);
  readonly dialog = inject(MatDialog);

  private _applicationRole!: ApplicationRole;
  @Input()
  get applicationRole(): ApplicationRole {
    return this._applicationRole;
  }

  set applicationRole(value: ApplicationRole) {
    if (value) {
      this._applicationRole = value;
      this.tableView = false;
      if (!value.id || value.id <= 0) {
        this.isNew.set(true);
      }
      this.applicationRoleChange.emit(value);
    }
    this.hotNest = this.getNest();

    this.hotNest.form?.formGroup.patchValue(this.applicationRole, {
      emitEvent: false,
    });
  }
  @Output() applicationRoleChange = new EventEmitter<ApplicationRole>();

  constructor() {}

  ngOnInit() {
    this.loadRouting();
    if (this.data) {
      this.applicationRole = this.data;
    }
  }

  getNest() {
    return {
      form: {
        titleKey: 'name',
        formGroup: new FormGroup({
          id: new FormControl(null),
          name: new FormControl('', Validators.required),
          description: new FormControl('', Validators.required),
          claimIds: new FormControl([]),
        }),
        cols: 6,
        // If you're using HotFormListItem or a similar dynamic form builder:
        formGroupOptions: [
          new HotFormListItem('id', true, undefined, undefined, 2, 1).text(
            'ID.',
          ),
          new HotFormListItem('name', true, undefined, undefined, 2, 1).text(
            'Role Name',
          ),

          new HotFormListItem(
            'description',
            true,
            undefined,
            undefined,
            2,
            1,
          ).text('Description'),
          new HotFormListItem(
            'claimIds',
            undefined,
            undefined,
            undefined,
            1,
            1,
          ).searchSelect(
            'Claims',
            'id',
            'description',
            (query?: any, refresh?: boolean) => {
              return this.getClaims(query, refresh);
            },
            -1,
          ),
        ],
      },
      name: 'Roles',
      titleKey: 'name',
      componentInputPropertyName: 'applicationRole',
      componentOutputPropertyName: 'applicationRole',
      dialogRef: signal(this.dialogRef),

      component: signal(RoleDesignerComponent),
      tabComponents: signal(this.createTabs()),
      hotResults: (query: any, refresh?: boolean) => {
        return this.loadRoles(query, refresh || this.tableView);
      },
      routerLink: (asset: ApplicationRole) => {
        this.router.navigate(['/editRole', asset.id], {
          state: {
            applicationRoleId: asset.id,
          }, // Optional: Extra data
        });
      },
      saveSubscription: (asset: ApplicationRole) => {
        this.roleService
          .putRole(asset)
          .pipe(takeUntil(this.unsubscribe))
          .subscribe(
            (response) => {
              if (response) {
                this._snackBar.open(
                  'Successfully Saved Role',
                  'Take No Action',
                  {
                    duration: 3000,
                    panelClass: ['mat-toolbar', 'mat-success'],
                  },
                );
                this.applicationRole = response;
                this.hotNest.form?.formGroup.patchValue(asset, {
                  emitEvent: false,
                });
                this.applicationRoleChange.emit(this._applicationRole);
              } else {
                this._snackBar.open('Failed Updating Role', 'Take No Action', {
                  duration: 3000,
                  panelClass: ['mat-toolbar', 'mat-warn'],
                });
              }
            },
            (error) => {
              this._snackBar.open('Failed Updating Role', 'Take No Action', {
                panelClass: ['mat-toolbar', 'mat-warn'],
              });
            },
          );
      },
      deleteSubscription: undefined,
      addSubscription: (asset: ApplicationRole) => {
        this._applicationRole = asset;
        this.roleService
          .postRole(this.applicationRole)
          .pipe(takeUntil(this.unsubscribe))
          .subscribe(
            (response) => {
              if (response) {
                this.router.navigate(['/editRole', response.id], {
                  state: {
                    applicationRoleId: response.id,
                  }, // Optional: Extra data
                });
                this._snackBar.open(
                  'Successfully Created New Role',
                  'Take No Action',
                  {
                    duration: 3000,
                    panelClass: ['mat-toolbar', 'mat-success'],
                  },
                );
                this._applicationRole = response;
              } else {
                this._snackBar.open(
                  'Failed Creating Role Info',
                  'Take No Action',
                  {
                    duration: 3000,
                    panelClass: ['mat-toolbar', 'mat-warn'],
                  },
                );
              }
            },
            (error) => {
              this._snackBar.open(
                'Failed Creating Role Info',
                'Take No Action',
                {
                  panelClass: ['mat-toolbar', 'mat-warn'],
                },
              );
            },
          );
      },
      modalSubscription: this.tableView
        ? () => {
            {
              const dialogRef = this.dialog.open(RoleDesignerComponent, {
                hasBackdrop: true,
                autoFocus: false,
                height: '40%',
                width: '60%',
                disableClose: false,
                data: {
                  nest: this.hotNest,
                  value: { id: 0 },
                }, // Pass data here
              });
              dialogRef
                .afterClosed()
                .pipe(takeUntil(this.unsubscribe))
                .subscribe((result) => {
                  if (this.hotNest.addSubscription && result != undefined) {
                    this.hotNest.addSubscription(result);
                  }
                });
            }
          }
        : undefined,
    };
  }
  loadRouting(): void {
    this.route.paramMap
      .pipe(takeUntil(this.unsubscribe))
      .subscribe((params) => {
        if (JSON.stringify(params) !== '{}') {
          if (params.get('id') === null) {
            this.applicationRole = this.applicationRole;
            return;
          }
          if (params.get('id') !== null) {
            this.roleService
              .getRoleById(+(params.get('id') || 0))
              .pipe(takeUntil(this.unsubscribe))
              .subscribe({
                next: (response) => {
                  if (response) {
                    this.applicationRole = response;
                    this.getClaims()
                      .pipe(takeUntil(this.unsubscribe))
                      .subscribe((response) => {
                        this.allClaims = response?.results;
                        this.prepareGroupedClaims();
                      });
                    return;
                    //this.hotNest = this.getNest();
                  } else {
                    this.showError('Failed Getting Role Info');
                  }
                },
                error: () => this.showError('Failed Getting Role Info'),
              });
          }
          if (+(params.get('id') || 0) <= 0) {
            this.applicationRole = this.applicationRole;
            this.isNew.set(true);
            return;
          }
        }
      });
  }
  createTabs(): HotNest[] {
    return [
      // {
      //   name: 'People',
      //   component: signal(PeopleComponent),
      //   titleKey: 'firstName',
      //   componentInputPropertyName: 'asset',
      //   componentOutputPropertyName: 'person',
      //   tabComponents: signal([]),
      //   form: {
      //     formGroup: new FormGroup({}),
      //     formGroupOptions: [],
      //   },
      // },
      // {
      //   name: 'Address',
      //   component: signal(CompanyAddressComponent),
      //   titleKey: 'streetAddress',
      //   componentInputPropertyName: 'asset',
      //   componentOutputPropertyName: 'address',
      //   tabComponents: signal([]),
      //   form: {
      //     formGroup: new FormGroup({}),
      //     formGroupOptions: [],
      //   },
      // },
    ];
  }

  loadRoles(query?: any, forceRefresh = false): Observable<any> {
    if (!this.isNew()) {
      return this.roleService.getRoles(query, forceRefresh).pipe(
        takeUntil(this.unsubscribe),
        map((response) => {
          if (response) {
            return response; // Transform the data
          } else {
            this._snackBar.open('Failed', 'Take No Action', {
              duration: 3000,
              panelClass: ['mat-toolbar', 'mat-warn'],
            });
            return [];
          }
        }),
      );
    }
    return of([]);
    // if (this.person) {
    //   return this.getPersonAssets();
    // }
  }

  rebuildApplicationRole(): ApplicationRole {
    const selectedClaimIds: number[] = [];

    for (const groupKey in this.groupedClaims) {
      const group = this.groupedClaims[groupKey];
      for (const verb of group.verbs) {
        const claim = group.claims[verb];
        if (claim.selected) {
          selectedClaimIds.push(claim.actualId);
        }
      }
    }

    const updatedRole: ApplicationRole = {
      ...this.applicationRole,
      claimIds: selectedClaimIds,
    };

    return updatedRole;
  }
  getClaims(query?: any, refresh?: boolean): Observable<any> {
    return this.claimService
      .getClaims(refresh || this.isNew() || this.dialogRef != undefined)
      .pipe(
        takeUntil(this.unsubscribe),
        map((response) => {
          if (response) {
            return response;
          } else {
            return [];
          }
        }),
        catchError((error) => {
          throw error;
        }),
      );
  }

  private prepareGroupedClaims() {
    const grouped: GroupedClaims = {};

    for (const claim of this.allClaims) {
      const parts = claim.name.split(':');

      let resourceKey: string;
      let verb: string;

      if (parts.length >= 2) {
        resourceKey = parts.slice(0, parts.length - 1).join(':'); // all but last
        verb = parts[parts.length - 1]; // last part
      } else {
        // Handle claims with no colon
        resourceKey = 'general';
        verb = claim.name;
      }

      if (!grouped[resourceKey]) {
        grouped[resourceKey] = {
          verbs: [],
          claims: {},
        };
      }

      if (!grouped[resourceKey].verbs.includes(verb)) {
        grouped[resourceKey].verbs.push(verb);
      }

      grouped[resourceKey].claims[verb] = {
        fullId: claim.name,
        actualId: claim.id,
        description: claim.description,
        selected: this.applicationRole.claimIds.includes(claim.id),
      };
    }

    this.groupedClaims = grouped;
  }

  toggleClaim(resourceKey: string, verb: string) {
    const claimEntry = this.groupedClaims[resourceKey].claims[verb];
    claimEntry.selected = !claimEntry.selected;

    if (claimEntry.selected) {
      if (!this.applicationRole.claimIds.includes(claimEntry.actualId)) {
        this.applicationRole.claimIds.push(claimEntry.actualId);
      }
    } else {
      this.applicationRole.claimIds = this.applicationRole.claimIds.filter(
        (id: number) => id !== claimEntry.actualId,
      );
    }
  }

  selectAll() {
    Object.values(this.groupedClaims).forEach((group) => {
      Object.values(group.claims).forEach((claim) => {
        claim.selected = true;
        if (!this.applicationRole.claimIds.includes(claim.actualId)) {
          this.applicationRole.claimIds.push(claim.actualId);
        }
      });
    });
  }

  clearAll() {
    Object.values(this.groupedClaims).forEach((group) => {
      Object.values(group.claims).forEach((claim) => {
        claim.selected = false;
      });
    });
    this.applicationRole.claimIds = [];
  }
  private showMessage(message: string, type: 'success' | 'warn'): void {
    this._snackBar.open(message, 'Close', {
      duration: 3000,
      panelClass: ['mat-toolbar', `mat-${type}`],
    });
  }

  private showError(message: string): void {
    this.showMessage(message, 'warn');
  }
  ngOnDestroy() {
    //this.actionService.hasSaveEvent(false, 'Address');
  }
}

interface ClaimVerbGroup {
  resourceKey: string; // e.g. "accountdenialsindex" or "company:1"
  verbs: string[]; // e.g. ["read", "edit", "delete"]
}

interface GroupedClaims {
  [resourceKey: string]: {
    verbs: string[];
    claims: {
      [verb: string]: {
        fullId: string;
        actualId: number;
        description: string;
        selected: boolean;
      };
    };
  };
}
