import {
  Component,
  EventEmitter,
  inject,
  Input,
  OnDestroy,
  OnInit,
  Output,
  signal,
} from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, map, Observable, of, Subject, takeUntil } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { HotFormGroup, HotFormListItem, HotNest, HotNesterizerComponent, mapApiResponseToPagedResults } from 'standards-components';
import { BasicRackResponseDTO, RackService } from 'src/app/api';
import { InventoryItemComponent } from '../../inventory-item/inventory-item.component';
import { ShelfComponent } from '../../shelf-editor/shelves/shelves.component';
@Component({
  selector: 'app-rack',
  templateUrl: './racks.component.html',
  styleUrls: ['./racks.component.css'],
  imports: [HotNesterizerComponent],
  standalone: true,
})
export class RackComponent implements OnInit, OnDestroy {

  // ── Dialog / Injection ───────────────────────────────
  dialogRef = inject<MatDialogRef<RackComponent>>(MatDialogRef, { optional: true })!;
  data = inject<BasicRackResponseDTO>(MAT_DIALOG_DATA, { optional: true })!;

  private snackBar = inject(MatSnackBar);
  private unsubscribe = new Subject<void>();
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  readonly dialog = inject(MatDialog);
  private rackService = inject(RackService);

  // ── State ────────────────────────────────────────────
  hotNest!: HotNest;
  isNew = signal(false);
  @Input() nestCount = 0;
  @Input() tableView = true;

  // ── Input / Output ───────────────────────────────────
  private _rack!: BasicRackResponseDTO;

  @Input()
  set rack(value: BasicRackResponseDTO) {
    if (value) {
      this._rack = value;
      this.tableView = false;
      if (!value.id) this.isNew.set(true);
      this.rackChange.emit(value);
    }
    this.hotNest = this.getNest();
    this.hotNest.form?.formGroup.patchValue(value ?? {}, { emitEvent: false });
  }

  get rack(): BasicRackResponseDTO {
    return this._rack;
  }

  @Output() rackChange = new EventEmitter<BasicRackResponseDTO>();

  // ── Lifecycle ────────────────────────────────────────
  ngOnInit(): void {
    if (this.data) this.rack = this.data;
    else this.loadRouting();
  }

  
  getNest(): HotNest {
    return {
      form: {
        formGroup: new FormGroup({
          id: new FormControl(this._rack?.id || ''),
          label: new FormControl(this._rack?.label || '', Validators.required),
          x: new FormControl(this._rack?.x || 0),
          y: new FormControl(this._rack?.y || 0),
          width: new FormControl(this._rack?.width || 0, [Validators.required, Validators.min(0)]),
          height: new FormControl(this._rack?.height || 0, [Validators.required, Validators.min(0)]),
          depth: new FormControl(this._rack?.depth || null),
          rotation: new FormControl(this._rack?.rotation || 0),
          zone: new FormControl(this._rack?.zone || ''),
          type: new FormControl(this._rack?.type || ''),
          max_weight_capacity: new FormControl((this._rack as any)?.max_weight_capacity || null),
          is_active: new FormControl(this._rack?.is_active ?? true),
        }),
        cols: 3,
        id: 'id',
        formGroupOptions: [
          new HotFormListItem('label', true).text('Label'),
          new HotFormListItem('zone', false).text('Zone'),
          new HotFormListItem('type', false).text('Type'),
          new HotFormListItem('width', true).number('Width (ft)'),
          new HotFormListItem('height', true).number('Height (ft)'),
          new HotFormListItem('depth', false).number('Depth (ft)'),
          new HotFormListItem('rotation', false).number('Rotation (°)'),
          new HotFormListItem('max_weight_capacity', false).number('Max Weight Capacity'),
          new HotFormListItem('is_active', false).checkbox('Active'),
        ],
      },
      hotResults: (query: any, refresh?: boolean) => this.loadAll(query, refresh),
      routerLink: (rack: BasicRackResponseDTO) => {
        this.router.navigateByUrl(`/editRack/${rack.id}`);
      },
      buttons: [
        {
                label: 'View Warehouse Map',
                icon: 'map',
                description:
                  'View/Edit Map Layout for All Racks',
                color: '',
                showInTableView: true,
                showInRecordView: false,
                functionSubscription: (result: any) => {
                 
                  this.router.navigateByUrl(`/warehouseeditor/${this.rack.id}`)
                 
                },
              },

                      {
                label: 'View Rack Map',
                icon: 'map',
                description:
                  'View/Edit Map Layout for this Rack',
                color: '',
                showInTableView: false,
                showInRecordView: true,
                functionSubscription: (result: any) => {
                 
                  this.router.navigateByUrl(`/editRackMap/${this.rack.id}`)
                 
                },
              },
      ],
      name: 'Racks',
      titleKey: 'label',
      componentInputPropertyName: 'rack',
      componentOutputPropertyName: 'rack',
      dialogRef: signal(this.dialogRef),
      tabComponents: signal(this.createTabs()),
      banner: this._rack ? 'Edit Rack' : 'New Rack',
      component: signal(RackComponent),

      saveSubscription: (rack: BasicRackResponseDTO) => {
        this.rackService.updateApiV1RackIdPut(rack.id.toString(), rack)
          .pipe(takeUntil(this.unsubscribe))
          .subscribe({
            next: response => {
              if (response) {
                this.hotNest.form?.formGroup.patchValue(response, { emitEvent: false });
                this.rackChange.emit(response.data);
                this.showMessage('Successfully Saved Rack', 'success');
              } else {
                this.showMessage('Failed Updating Rack', 'warn');
              }
            },
            error: () => this.showError('Failed Updating Rack'),
          });
      },

      deleteSubscription: (rack: BasicRackResponseDTO) => {
        this.rackService.softDeleteApiV1RackSoftIdDelete(rack.id.toString())
          .pipe(takeUntil(this.unsubscribe))
          .subscribe({
            next: response => {
              this.showMessage(
                response ? 'Successfully Deleted Rack' : 'Failed Deleting Rack',
                response ? 'success' : 'warn',
              );
            },
            error: () => this.showError('Failed Deleting Rack'),
          });
      },

      addSubscription: (rack: BasicRackResponseDTO) => {
        this.rackService.createApiV1RackPost(rack)
          .pipe(takeUntil(this.unsubscribe))
          .subscribe({
            next: response => {
              if (response) {
                this.hotNest = this.getNest();
                this.isNew.set(false);
                this.showMessage('Successfully Created Rack', 'success');
              } else {
                this.showMessage('Failed Creating Rack', 'warn');
              }
            },
            error: () => this.showError('Failed Creating Rack'),
          });
      },

      modalSubscription: () => {
        const dialogRef = this.dialog.open(RackComponent, {
          hasBackdrop: true,
          autoFocus: false,
          height: '60%',
          width: '70%',
          disableClose: false,
          data: { nest: this.hotNest, value: { id: '' } },
        });

        dialogRef.afterClosed()
          .pipe(takeUntil(this.unsubscribe))
          .subscribe(result => {
            if (result && this.hotNest.addSubscription) {
              this.hotNest.addSubscription(result);
            }
          });
      },
    };
  }

  // ── Routing ──────────────────────────────────────────
  loadRouting(): void {
    this.route.paramMap
      .pipe(takeUntil(this.unsubscribe))
      .subscribe(params => {
        const rackId = params.get('rackId');

        if (!rackId) {
          this.rack = this.rack;
          return;
        }

        if (!rackId || rackId === '0') {
          this.isNew.set(true);
          this.rack = this.rack;
          return;
        }

        this.rackService.getByIdApiV1RackIdGet(rackId)
          .pipe(takeUntil(this.unsubscribe))
          .subscribe({
            next: response => {
              if (response) this.rack = response.data;
              else this.showError('Failed Getting Rack Info');
            },
            error: () => this.showError('Failed Getting Rack Info'),
          });
      });
  }

  // ── Data Loading ─────────────────────────────────────
  loadAll(query?: any, refresh?: boolean): Observable<any> {
    return this.getAll(query, refresh);
  }

  getAll(query?: any, refresh?: boolean): Observable<any> {
return this.rackService.listAllApiV1RackGet(
        query?.page,
        query?.pageSize,
        false,
        query?.query == 'all' ? '' : query?.query,
        query?.sortBy ?? 'sku',
        query?.sortDirection,
      )
      .pipe(
        takeUntil(this.unsubscribe),
        map((response) => {
          if (response) {
            console.log(response);
            return mapApiResponseToPagedResults(response);
          } else {
            return [];
          }
        }),
        catchError((error) => {
          throw error;
        }),
      );

  }

  // ── Tabs ─────────────────────────────────────────────
  createTabs(): HotNest[] {
    return [
            {
        name: 'Shelves',
        component: signal(ShelfComponent),
        titleKey: 'name',
        componentInputPropertyName: 'rack',
        componentOutputPropertyName: 'rack',
        tabComponents: signal([]),
        form: {
          formGroup: new FormGroup({}),
          formGroupOptions: [],
        },
      },
      {
        name: 'Inventory',
        component: signal(InventoryItemComponent),
        titleKey: 'name',
        componentInputPropertyName: 'inventory',
        componentOutputPropertyName: 'inventory',
        tabComponents: signal([]),
        form: {
          formGroup: new FormGroup({}),
          formGroupOptions: [],
        },
      },
    ];
  }

  // ── Helpers ──────────────────────────────────────────
  private showMessage(message: string, type: 'success' | 'warn'): void {
    this.snackBar.open(message, 'Close', {
      duration: 3000,
      panelClass: ['mat-toolbar', `mat-${type}`],
    });
  }

  private showError(message: string): void {
    this.showMessage(message, 'warn');
  }
  ngOnDestroy() {
    this.unsubscribe.next();
    this.unsubscribe.complete();
  }
}