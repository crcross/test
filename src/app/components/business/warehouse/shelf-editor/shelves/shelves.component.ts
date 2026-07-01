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
import { HotFormListItem, HotNest, HotNesterizerComponent, mapApiResponseToPagedResults } from 'standards-components';
import { BasicRackResponseDTO, BasicShelfResponseDTO, RackService, ShelfService } from 'src/app/api';
import { InventoryItemComponent } from '../../inventory-item/inventory-item.component';
import { BinComponent } from '../../bins/bin/bin.component';

@Component({
  selector: 'app-shelf',
  templateUrl: './shelves.component.html',
  styleUrls: ['./shelves.component.css'],
  imports: [HotNesterizerComponent],
  standalone: true,
})
export class ShelfComponent implements OnInit, OnDestroy {

  // ── Dialog / Injection ───────────────────────────────
  dialogRef = inject<MatDialogRef<ShelfComponent>>(MatDialogRef, { optional: true })!;
  data = inject<BasicShelfResponseDTO>(MAT_DIALOG_DATA, { optional: true })!;

  private snackBar = inject(MatSnackBar);
  private unsubscribe = new Subject<void>();
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  readonly dialog = inject(MatDialog);
  private shelfService = inject(ShelfService);
  private rackService = inject(RackService);

  // ── State ────────────────────────────────────────────
  hotNest!: HotNest;
  isNew = signal(false);
  @Input() nestCount = 0;
  @Input() tableView = true;

  // ── Parent Rack (optional context) ───────────────────
  private _rack!: BasicRackResponseDTO;

  @Input()
  set rack(value: BasicRackResponseDTO) {
    if (value) {
      this._rack = value;
    }
  }

  get rack(): BasicRackResponseDTO {
    return this._rack;
  }

  // ── Input / Output ───────────────────────────────────
  private _shelf!: BasicShelfResponseDTO;

  @Input()
  set shelf(value: BasicShelfResponseDTO) {
    if (value) {
      this._shelf = value;
      this.tableView = false;
      if (!value.id) this.isNew.set(true);
      this.shelfChange.emit(value);
    }
    this.hotNest = this.getNest();
    this.hotNest.form?.formGroup.patchValue(value ?? {}, { emitEvent: false });
  }

  get shelf(): BasicShelfResponseDTO {
    return this._shelf;
  }

  @Output() shelfChange = new EventEmitter<BasicShelfResponseDTO>();

  // ── Lifecycle ────────────────────────────────────────
  ngOnInit(): void {
    if (this.data) this.shelf = this.data;
    this.loadRouting();
  }

  // ── Nest Definition ──────────────────────────────────
  getNest(): HotNest {
    return {
      form: {
        formGroup: new FormGroup({
          id: new FormControl(this._shelf?.id || ''),
          label: new FormControl(this._shelf?.label || '', Validators.required),
          x: new FormControl(this._shelf?.x || 0),
          y: new FormControl(this._shelf?.y || 0),
          width: new FormControl(this._shelf?.width || 0, [Validators.required, Validators.min(0)]),
          height: new FormControl(this._shelf?.height || 0, [Validators.required, Validators.min(0)]),
          depth: new FormControl((this._shelf as any)?.depth || null),
          rotation: new FormControl(this._shelf?.rotation || 0),
          rack_id: new FormControl(this._shelf?.rack_id || this._rack?.id || null),
          zone: new FormControl(this._shelf?.zone || ''),
          type: new FormControl(this._shelf?.type || ''),
          max_weight_capacity: new FormControl((this._shelf as any)?.max_weight_capacity || null),
          is_active: new FormControl(this._shelf?.is_active ?? true),
        }),
        cols: 3,
        id: 'id',
        formGroupOptions: [
          new HotFormListItem('label', true).text('Label'),
          new HotFormListItem('rack_id', false).searchSelect(
            'Rack',
            'id',
            'label',
            (query?: any, refresh?: boolean): Observable<any> => this.getRacks(query, refresh),
            1,
          ),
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
      routerLink: (shelf: BasicShelfResponseDTO) => {
        this.router.navigateByUrl(`/editShelf/${shelf.id}`);
      },
      name: 'Shelves',
      titleKey: 'label',
      componentInputPropertyName: 'shelf',
      componentOutputPropertyName: 'shelf',
      dialogRef: signal(this.dialogRef),
      tabComponents: signal(this.createTabs()),
      banner: this._shelf ? 'Edit Shelf' : 'New Shelf',
      component: signal(ShelfComponent),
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
                 
                  this.router.navigateByUrl(`/editRackMap/${this.rack.id}`)
                 
                },
              },

                      {
                label: 'View Shelf Map',
                icon: 'shelf',
                description:
                  'View/Edit Map Layout for this Rack',
                color: '',
                showInTableView: false,
                showInRecordView: true,
                functionSubscription: (result: any) => {
                 
                  this.router.navigateByUrl(`/editShelfMap/${this.shelf.id}`)
                 
                },
              },
      ],
      saveSubscription: (shelf: BasicShelfResponseDTO) => {
        this.shelfService.updateApiV1ShelfIdPut(shelf.id.toString(), shelf)
          .pipe(takeUntil(this.unsubscribe))
          .subscribe({
            next: response => {
              if (response) {
                this.hotNest.form?.formGroup.patchValue(response, { emitEvent: false });
                this.shelfChange.emit(response.data);
                this.showMessage('Successfully Saved Shelf', 'success');
              } else {
                this.showMessage('Failed Updating Shelf', 'warn');
              }
            },
            error: () => this.showError('Failed Updating Shelf'),
          });
      },

      deleteSubscription: (shelf: BasicShelfResponseDTO) => {
        this.shelfService.softDeleteApiV1ShelfSoftIdDelete(shelf.id.toString())
          .pipe(takeUntil(this.unsubscribe))
          .subscribe({
            next: response => {
              this.showMessage(
                response ? 'Successfully Deleted Shelf' : 'Failed Deleting Shelf',
                response ? 'success' : 'warn',
              );
            },
            error: () => this.showError('Failed Deleting Shelf'),
          });
      },

      addSubscription: (shelf: BasicShelfResponseDTO) => {
        this.shelfService.createApiV1ShelfPost(shelf)
          .pipe(takeUntil(this.unsubscribe))
          .subscribe({
            next: response => {
              if (response) {
                this.hotNest = this.getNest();
                this.isNew.set(false);
                this.showMessage('Successfully Created Shelf', 'success');
              } else {
                this.showMessage('Failed Creating Shelf', 'warn');
              }
            },
            error: () => this.showError('Failed Creating Shelf'),
          });
      },

      modalSubscription: () => {
        const dialogRef = this.dialog.open(ShelfComponent, {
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
        const shelfId = params.get('shelfId');

        if (!shelfId) {
          this.shelf = this.shelf;
          return;
        }

        if (shelfId === '0') {
          this.isNew.set(true);
          this.shelf = this.shelf;
          return;
        }

        this.shelfService.getByIdApiV1ShelfIdGet(shelfId)
          .pipe(takeUntil(this.unsubscribe))
          .subscribe({
            next: response => {
              if (response) this.shelf = response.data;
              else this.showError('Failed Getting Shelf Info');
            },
            error: () => this.showError('Failed Getting Shelf Info'),
          });
      });
  }

  // ── Data Loading ─────────────────────────────────────
  loadAll(query?: any, refresh?: boolean): Observable<any> {
    if (this._rack) {
      return this.getByRack(query, this._rack.id, refresh);
    }
    return this.getAll(query, refresh);
  }

  getAll(query?: any, refresh?: boolean): Observable<any> {
    return this.shelfService.listAllApiV1ShelfGet(
      query?.page,
      query?.pageSize,
      false,
      query?.query === 'all' ? '' : query?.query,
      query?.sortBy ?? 'label',
      query?.sortDirection,
    ).pipe(
      takeUntil(this.unsubscribe),
      map(response => response ? mapApiResponseToPagedResults(response) : []),
      catchError(error => { throw error; }),
    );
  }

  getByRack(query?: any, rackId?: string, refresh?: boolean): Observable<any> {
    return this.shelfService.getByRackApiV1ShelfRackIdShelfsGet(rackId!)
      .pipe(
        takeUntil(this.unsubscribe),
        map(response => response ? mapApiResponseToPagedResults(response) : []),
        catchError(error => { throw error; }),
      );
  }

  getRacks(query?: any, refresh?: boolean): Observable<any> {
    return this.rackService.listAllApiV1RackGet(
      query?.page,
      query?.pageSize,
      false,
      query?.query === 'all' ? '' : query?.query,
      query?.sortBy ?? 'label',
      query?.sortDirection,
    ).pipe(
      takeUntil(this.unsubscribe),
      map(response => response ? mapApiResponseToPagedResults(response) : []),
      catchError(error => { throw error; }),
    );
  }

  // ── Tabs ─────────────────────────────────────────────
createTabs(): HotNest[] {
    return [
            {
        name: 'Bins',
        component: signal(BinComponent),
        titleKey: 'name',
        componentInputPropertyName: 'shelf',
        componentOutputPropertyName: 'shelf',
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
        componentInputPropertyName: 'shelf',
        componentOutputPropertyName: 'shelf',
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

  ngOnDestroy(): void {
    this.unsubscribe.next();
    this.unsubscribe.complete();
  }
}