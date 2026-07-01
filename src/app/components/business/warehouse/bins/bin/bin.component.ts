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
import { BasicBinResponseDTO, BasicShelfResponseDTO, BinService, ShelfService } from 'src/app/api';
import { InventoryItemComponent } from '../../inventory-item/inventory-item.component';

@Component({
  selector: 'app-bin',
  templateUrl: './bin.component.html',
  styleUrls: ['./bin.component.css'],
  imports: [HotNesterizerComponent],
  standalone: true,
})
export class BinComponent implements OnInit, OnDestroy {

  // ── Dialog / Injection ───────────────────────────────
  dialogRef = inject<MatDialogRef<BinComponent>>(MatDialogRef, { optional: true })!;
  data = inject<BasicBinResponseDTO>(MAT_DIALOG_DATA, { optional: true })!;

  private snackBar = inject(MatSnackBar);
  private unsubscribe = new Subject<void>();
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  readonly dialog = inject(MatDialog);
  private binService = inject(BinService);
  private shelfService = inject(ShelfService);

  // ── State ────────────────────────────────────────────
  hotNest!: HotNest;
  isNew = signal(false);
  @Input() nestCount = 0;
  @Input() tableView = true;

  // ── Parent Shelf (optional context) ──────────────────
  private _shelf!: BasicShelfResponseDTO;

  @Input()
  set shelf(value: BasicShelfResponseDTO) {
    if (value) {
      this._shelf = value;
    }
  }

  get shelf(): BasicShelfResponseDTO {
    return this._shelf;
  }

  // ── Input / Output ───────────────────────────────────
  private _bin!: BasicBinResponseDTO;

  @Input()
  set bin(value: BasicBinResponseDTO) {
    if (value) {
      this._bin = value;
      this.tableView = false;
      if (!value.id) this.isNew.set(true);
      this.binChange.emit(value);
    }
    this.hotNest = this.getNest();
    this.hotNest.form?.formGroup.patchValue(value ?? {}, { emitEvent: false });
  }

  get bin(): BasicBinResponseDTO {
    return this._bin;
  }

  @Output() binChange = new EventEmitter<BasicBinResponseDTO>();

  // ── Lifecycle ────────────────────────────────────────
  ngOnInit(): void {
    if (this.data) this.bin = this.data;
    else this.loadRouting();
  }

  // ── Nest Definition ──────────────────────────────────
  getNest(): HotNest {
    return {
      form: {
        formGroup: new FormGroup({
          id: new FormControl(this._bin?.id || ''),
          label: new FormControl(this._bin?.label || '', Validators.required),
          x: new FormControl(this._bin?.x || 0),
          y: new FormControl(this._bin?.y || 0),
          width: new FormControl(this._bin?.width || 0, [Validators.required, Validators.min(0)]),
          height: new FormControl(this._bin?.height || 0, [Validators.required, Validators.min(0)]),
          depth: new FormControl((this._bin as any)?.depth || null),
          rotation: new FormControl(this._bin?.rotation || 0),
          shelf_id: new FormControl(this._bin?.shelf_id || this._shelf?.id || null),
          zone: new FormControl(this._bin?.zone || ''),
          type: new FormControl(this._bin?.type || ''),
          max_weight_capacity: new FormControl((this._bin as any)?.max_weight_capacity || null),
          is_active: new FormControl(this._bin?.is_active ?? true),
        }),
        cols: 3,
        id: 'id',
        formGroupOptions: [
          new HotFormListItem('label', true).text('Label'),
          new HotFormListItem('shelf_id', false).searchSelect(
            'Shelf',
            'id',
            'label',
            (query?: any, refresh?: boolean): Observable<any> => this.getShelves(query, refresh),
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
      routerLink: (bin: BasicBinResponseDTO) => {
        this.router.navigateByUrl(`/editBin/${bin.id}`);
      },
      name: 'Bins',
      titleKey: 'label',
      componentInputPropertyName: 'bin',
      componentOutputPropertyName: 'bin',
      dialogRef: signal(this.dialogRef),
      tabComponents: signal(this.createTabs()),
      banner: this._bin ? 'Edit Bin' : 'New Bin',
      component: signal(BinComponent),

      saveSubscription: (bin: BasicBinResponseDTO) => {
        this.binService.updateApiV1BinIdPut(bin.id.toString(), bin)
          .pipe(takeUntil(this.unsubscribe))
          .subscribe({
            next: response => {
              if (response) {
                this.hotNest.form?.formGroup.patchValue(response, { emitEvent: false });
                this.binChange.emit(response.data);
                this.showMessage('Successfully Saved Bin', 'success');
              } else {
                this.showMessage('Failed Updating Bin', 'warn');
              }
            },
            error: () => this.showError('Failed Updating Bin'),
          });
      },

      deleteSubscription: (bin: BasicBinResponseDTO) => {
        this.binService.softDeleteApiV1BinSoftIdDelete(bin.id.toString())
          .pipe(takeUntil(this.unsubscribe))
          .subscribe({
            next: response => {
              this.showMessage(
                response ? 'Successfully Deleted Bin' : 'Failed Deleting Bin',
                response ? 'success' : 'warn',
              );
            },
            error: () => this.showError('Failed Deleting Bin'),
          });
      },

      addSubscription: (bin: BasicBinResponseDTO) => {
        this.binService.createApiV1BinPost(bin)
          .pipe(takeUntil(this.unsubscribe))
          .subscribe({
            next: response => {
              if (response) {
                this.hotNest = this.getNest();
                this.isNew.set(false);
                this.showMessage('Successfully Created Bin', 'success');
              } else {
                this.showMessage('Failed Creating Bin', 'warn');
              }
            },
            error: () => this.showError('Failed Creating Bin'),
          });
      },

      modalSubscription: () => {
        const dialogRef = this.dialog.open(BinComponent, {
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
        const binId = params.get('binId');

        if (!binId) {
          this.bin = this.bin;
          return;
        }

        if (binId === '0') {
          this.isNew.set(true);
          this.bin = this.bin;
          return;
        }

        this.binService.getByIdApiV1BinIdGet(binId)
          .pipe(takeUntil(this.unsubscribe))
          .subscribe({
            next: response => {
              if (response) this.bin = response.data;
              else this.showError('Failed Getting Bin Info');
            },
            error: () => this.showError('Failed Getting Bin Info'),
          });
      });
  }

  // ── Data Loading ─────────────────────────────────────
  loadAll(query?: any, refresh?: boolean): Observable<any> {
    if (this._shelf) {
      return this.getByShelf(query, this._shelf.id.toString(), refresh);
    }
    return this.getAll(query, refresh);
  }

  getAll(query?: any, refresh?: boolean): Observable<any> {
    return this.binService.listAllApiV1BinGet(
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

  getByShelf(query?: any, shelfId?: string, refresh?: boolean): Observable<any> {
    return this.binService.getByShelfApiV1BinShelfIdBinsGet(shelfId!)
      .pipe(
        takeUntil(this.unsubscribe),
        map(response => response ? mapApiResponseToPagedResults(response) : []),
        catchError(error => { throw error; }),
      );
  }

  getShelves(query?: any, refresh?: boolean): Observable<any> {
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

  // ── Tabs ─────────────────────────────────────────────
  createTabs(): HotNest[] {
    return [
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

  ngOnDestroy(): void {
    this.unsubscribe.next();
    this.unsubscribe.complete();
  }
}