import {
  AfterViewInit,
  Component,
  computed,
  effect,
  ElementRef,
  EventEmitter,
  inject,
  Input,
  OnDestroy,
  OnInit,
  Output,
  signal,
  viewChild,
} from '@angular/core';
import {
  BasicRackResponseDTO,
  RackService,
  RackWriteDTO,
} from '../../../../api';
import { of, Subject, takeUntil } from 'rxjs';
import Konva from 'konva';

import { forkJoin, Observable } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { ActivatedRoute, Router } from '@angular/router';
import { MatIcon } from "@angular/material/icon";
import { HotFieldComponent, HotFormListItem, HotNest, HotNesterizerComponent, mapApiResponseToPagedResults } from "standards-components";
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { InventoryItemComponent } from '../inventory-item/inventory-item.component';
import { RackComponent } from "../rack-editor/racks/racks.component";

// Example of a Signal-based Rack Component logic
@Component({
  standalone: true,
  selector: 'app-warehouse-editor',
  templateUrl: './warehouse-editor.component.html',
  styleUrls: ['./warehouse-editor.component.css'],
  imports: [MatIcon, HotFieldComponent, HotNesterizerComponent, RackComponent],
})
export class WarehouseEditor implements OnInit, OnDestroy, AfterViewInit {
  private container = viewChild.required<ElementRef>('container');
  // ── Dialog / Injection ───────────────────────────────
  dialogRef = inject<MatDialogRef<WarehouseEditor>>(MatDialogRef, { optional: true })!;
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

  // State Signals
  layoutData = signal<BasicRackResponseDTO[]>([]);
  initialData = signal<string>(''); // Used to track changes
  tableViewForm = new FormGroup({
          tableView: new FormControl(false),
  });
  // Computed Signal to check if memory differs from initial load
  isDirty = computed(
    () => JSON.stringify(this.layoutData()) !== this.initialData(),
  );

  private stage!: Konva.Stage;
  private layer!: Konva.Layer;
  readonly gridSize = 20;
  private transformer!: Konva.Transformer;

  editingWarehouse = signal(true);
  editingRack = signal(false);
  editingShelf = signal(false);

  constructor() {
    // Redraw only when the data structure changes
    effect(() => {
      const racks = this.layoutData();
      if (this.layer) this.renderRacks(racks);
    });
  }



  ngOnInit(): void {
    this.loadData();
        if (this.data) this.rack = this.data;
    this.loadRouting();
  }
ngAfterViewInit(): void {
  setTimeout(() => this.initCanvas(), 0);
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
        this.router.navigateByUrl(`/editRackMap/${rack.id}`);
      },
      name: 'Racks',
      titleKey: 'label',
      componentInputPropertyName: 'rack',
      componentOutputPropertyName: 'rack',
      dialogRef: signal(this.dialogRef),
      tabComponents: signal(this.createTabs()),
      banner: this._rack ? 'Edit Rack' : 'New Rack',
      component: signal(WarehouseEditor),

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
        const dialogRef = this.dialog.open(WarehouseEditor, {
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













zoomLevel = signal<number>(100);

zoomIn() {
  this.applyZoom(1.1);
}

zoomOut() {
  this.applyZoom(0.9);
}

resetZoom() {
  // adjust for whatever canvas library you're using
  this.stage.scale({ x: 1, y: 1 });
  this.stage.position({ x: 0, y: 0 });
  this.stage.batchDraw();
  this.zoomLevel.set(100);
}

applyZoom(factor: number, pointer?: { x: number; y: number }) {
  const oldScale = this.stage.scaleX();
  const newScale = Math.min(Math.max(oldScale * factor, 0.1), 5);

  if (pointer) {
    const mousePointTo = {
      x: (pointer.x - this.stage.x()) / oldScale,
      y: (pointer.y - this.stage.y()) / oldScale,
    };
    this.stage.scale({ x: newScale, y: newScale });
    this.stage.position({
      x: pointer.x - mousePointTo.x * newScale,
      y: pointer.y - mousePointTo.y * newScale,
    });
  } else {
    // Zoom toward center when using buttons
    const center = {
      x: this.stage.width() / 2,
      y: this.stage.height() / 2,
    };
    const mousePointTo = {
      x: (center.x - this.stage.x()) / oldScale,
      y: (center.y - this.stage.y()) / oldScale,
    };
    this.stage.scale({ x: newScale, y: newScale });
    this.stage.position({
      x: center.x - mousePointTo.x * newScale,
      y: center.y - mousePointTo.y * newScale,
    });
  }

  this.stage.batchDraw();
  this.zoomLevel.set(Math.round(newScale * 100));
}
  selectedRackId = signal<string | null>(null);
  selectedRack = computed(
    () =>
      this.layoutData().find(
        (r) => r.id.toString() === this.selectedRackId(),
      ) || null,
  );

  addRack(): void {
    const newRack: BasicRackResponseDTO = {
      id: 'NNN' + crypto.randomUUID(), // Use a negative temporary ID
      label: `NEW-${this.layoutData().length + 1}`,
      x: 100, // Default drop position
      y: 100,
      depth: 100,
      width: 100, // Standard dimensions
      height: 40,
      rotation: 0,
      zone: 'Unassigned',
      type: 'Static',
      is_active: true,
      created_by: '',
      created_at: new Date().getDate().toString(),
    };

    // Update signal; the effect() will automatically draw it
    this.layoutData.update((items) => [...items, newRack]);
  }
  loadData(): void {
    this.rackService
      .listAllApiV1RackGet(1, 200, false, '', 'x', 'asc')
      .pipe(takeUntil(this.unsubscribe))
      .subscribe((response) => {
        const data = response.data;
        this.layoutData.set(data);
        this.initialData.set(JSON.stringify(data)); // Snapshot for dirty checking
      });
  }

  private readonly PIXELS_PER_FOOT = 20;
  contextMenuVisible = signal(false);
  menuPosition = signal({ top: 0, left: 0 });

  private initCanvas(): void {
  const el = this.container().nativeElement;

  const width = el.offsetWidth || el.clientWidth || 800;
  const height = el.offsetHeight || el.clientHeight || 600;

  this.stage = new Konva.Stage({
    container: el,
    width,
    height,
    draggable: true,
  });
    this.layer = new Konva.Layer();
    this.stage.add(this.layer);

    this.transformer = new Konva.Transformer({
      rotateEnabled: true,
      anchorSize: 8,
      borderDash: [3, 3],
      ignoreStroke: true,
      padding: 2,
      boundBoxFunc: (oldBox, newBox) => {
        if (Math.abs(newBox.width) < 10 || Math.abs(newBox.height) < 10)
          return oldBox;
        return newBox;
      },
    });
    this.layer.add(this.transformer);

    // --- Unified Event Listeners ---
    this.stage.on('wheel', (e) => this.handleWheelZoom(e));

    this.stage.on('click tap', (e) => {
      if (e.target === this.stage) {
        this.transformer.nodes([]);
        this.selectedRackId.set(null);
        this.contextMenuVisible.set(false);
        this.layer.batchDraw();
      }
    });

    // Add this to your initCanvas()
    this.stage.on('contextmenu', (e) => {
      // 1. Prevent the default browser menu from popping up
      e.evt.preventDefault();

      // 2. Identify what was clicked
      const clickedNode =
        e.target.findAncestor('.rack-node') ||
        (e.target.hasName('rack-node') ? e.target : null);

      if (clickedNode) {
        // If we clicked a rack, select it first
        const rackId = clickedNode.id();
        this.selectedRackId.set(rackId);
        this.transformer.nodes([clickedNode]);
      } else {
        // Clicked the empty floor
        this.selectedRackId.set(null);
        this.transformer.nodes([]);
      }

      // 3. Position and show your menu
      const containerRect =
        this.container().nativeElement.getBoundingClientRect();
      const pointerPos = this.stage.getPointerPosition();

      if (pointerPos) {
        this.contextMenuVisible.set(true);
        this.menuPosition.set({
          top: containerRect.top + pointerPos.y,
          left: containerRect.left + pointerPos.x,
        });
      }

      this.layer.batchDraw();
    });

    window.addEventListener('resize', () => {
      this.stage.width(el.offsetWidth);
      this.stage.height(el.offsetHeight);
    });
  }

  private renderRacks(racks: BasicRackResponseDTO[]): void {
    if (!this.layer) return;

    // 1. CLEANUP: Avoid the dupe glitch
    this.transformer.nodes([]);
    this.layer.removeChildren();
    this.layer.add(this.transformer);

    const PIXELS_PER_FOOT = 20;

    racks.forEach((rack) => {
      const rackIdStr = rack.id.toString();

      const group = new Konva.Group({
        id: rackIdStr,
        x: rack.x,
        y: rack.y,
        width: rack.width,
        height: rack.depth ?? 0, // FLOOR footprint uses DEPTH
        rotation: rack.rotation || 0,
        draggable: true,
        name: 'rack-node',
      });

      const rect = new Konva.Rect({
        width: rack.width,
        height: rack.depth ?? 0, // FLOOR footprint uses DEPTH
        fill: '#3f51b5',
        stroke: '#1a237e',
        strokeWidth: 2,
        name: 'main-rect',
      });

      const labelText = new Konva.Text({
        text: rack.label,
        fontSize: 12,
        fontFamily: 'Arial',
        fill: 'white',
        align: 'center',
        verticalAlign: 'middle',
        width: rack.width,
        height: rack.depth ?? 0, // FLOOR footprint uses DEPTH
        listening: false,
      });

      // --- DIMENSION LINES ---
      const dimLines = new Konva.Group({ visible: false, listening: false });
      const widthLine = new Konva.Line({ stroke: '#ff5722', strokeWidth: 1 });
      const widthText = new Konva.Text({ fontSize: 10, fill: '#ff5722' });
      const depthLine = new Konva.Line({ stroke: '#ff5722', strokeWidth: 1 });
      const depthText = new Konva.Text({ fontSize: 10, fill: '#ff5722' });

      // GREEN LABEL: This represents the 3D Vertical Height
      const zHeightText = new Konva.Text({
        text: `H: ${(rack.height || 0) / this.PIXELS_PER_FOOT}  ft`, // Map to 'height' property
        fontSize: 10,
        fontStyle: 'bold',
        fill: '#4CAF50',
      });

      const updateDimensions = (w: number, d: number) => {
        widthLine.points([0, -15, w, -15]);
        widthText.setAttrs({
          x: w / 2 - 15,
          y: -28,
          text: `${(w / PIXELS_PER_FOOT).toFixed(1)} ft`,
        });

        depthLine.points([-15, 0, -15, d]);
        depthText.setAttrs({
          x: -45,
          y: d / 2 - 5,
          text: `${(d / PIXELS_PER_FOOT).toFixed(1)} ft`,
        });

        zHeightText.setAttrs({ x: w + 5, y: d + 5 });
      };

      updateDimensions(rack.width, rack.depth ?? 0);
      dimLines.add(widthLine, widthText, depthLine, depthText, zHeightText);
      group.add(rect, labelText, dimLines);

      // --- TRANSFORM EVENTS ---
      group.on('mouseenter', () => {
        dimLines.visible(true);
        this.layer.batchDraw();
      });
      group.on('mouseleave', () => {
        dimLines.visible(false);
        this.layer.batchDraw();
      });

      group.on('click tap', (e) => {
        e.cancelBubble = true;
        this.selectedRackId.set(rackIdStr);
        this.transformer.nodes([group]);
        this.layer.batchDraw();
      });

      group.on('dragmove', (e) => {
        // Optional: Grid Snapping Logic
        const x = Math.round(e.target.x() / this.gridSize) * this.gridSize;
        const y = Math.round(e.target.y() / this.gridSize) * this.gridSize;
        e.target.position({ x, y });
      });

      group.on('dragend', (e) => {
        this.updateLocalPosition(rack.id, e.target.x(), e.target.y());
      });

      group.on('transform', () => {
        const w = group.width() * group.scaleX();
        const d = group.height() * group.scaleY();
        updateDimensions(w, d);
      });
      group.on('transformend', () => {
        // 1. Get the current scale (this is what the transformer actually changed)
        const scaleX = group.scaleX();
        const scaleY = group.scaleY();
        const rotation = group.rotation();

        // 2. Calculate the NEW raw dimensions
        // We multiply the base width by the scale the user just dragged to
        const newWidth =
          Math.round((group.width() * scaleX) / this.gridSize) * this.gridSize;
        const newDepth =
          Math.round((group.height() * scaleY) / this.gridSize) * this.gridSize;

        // 3. APPLY the changes to the Konva node immediately
        // We must reset scale to 1, otherwise the next resize will be exponential
        group.setAttrs({
          width: newWidth,
          height: newDepth,
          scaleX: 1,
          scaleY: 1,
          rotation: rotation,
        });

        // 4. Update internal children so they don't look stretched
        rect.size({ width: newWidth, height: newDepth });
        labelText.size({ width: newWidth, height: newDepth });
        updateDimensions(newWidth, newDepth);

        // 5. Update Angular State
        // Pass the actual numbers, not the scaled ones
        this.updateLocalSize(rackIdStr, newWidth, newDepth, rotation);

        this.layer.batchDraw();
      });

      // ... (rest of your click/drag events) ...

      this.layer.add(group);
      if (rackIdStr === this.selectedRackId()) {
        this.transformer.nodes([group]);
      }
    });

    this.transformer.moveToTop();
    this.layer.batchDraw();
  }
private handleWheelZoom(e: any): void {
  e.evt.preventDefault();
  const scaleBy = 1.1;
  const oldScale = this.stage.scaleX();
  const pointer = this.stage.getPointerPosition();
  if (!pointer) return;

  const mousePointTo = {
    x: (pointer.x - this.stage.x()) / oldScale,
    y: (pointer.y - this.stage.y()) / oldScale,
  };

  const newScale = e.evt.deltaY > 0 ? oldScale / scaleBy : oldScale * scaleBy;
  const finalScale = Math.max(0.1, Math.min(newScale, 5));

  this.stage.scale({ x: finalScale, y: finalScale });
  this.stage.position({
    x: pointer.x - mousePointTo.x * finalScale,
    y: pointer.y - mousePointTo.y * finalScale,
  });
  this.stage.batchDraw();
  this.zoomLevel.set(Math.round(finalScale * 100)); // <- add this line
}

  updateLocalSize(id: string, w: number, d: number, r: number) {
    this.layoutData.update((items) =>
      items.map((item) => {
        if (item.id.toString() === id) {
          // Ensure you are mapping width -> width and depth -> depth (floor size)
          return { ...item, width: w, depth: d, rotation: r };
        }
        return item;
      }),
    );
  }

  saveLayout(): void {
    const finalData = this.layoutData();
    const rawInitial = this.initialData();
    const originalData: BasicRackResponseDTO[] = rawInitial
      ? JSON.parse(rawInitial)
      : [];
    const originalIds = new Set(originalData.map((r) => r.id.toString()));

    const requests: Observable<any>[] = [];

    finalData.forEach((rack) => {
      const rackId = rack.id.toString();

      // 1. Determine if it's an Update or a Create
      if (originalIds.has(rackId)) {
        // It exists in original data -> UPDATE
        // (Optionally: check if coordinates actually changed to skip redundant calls)
        requests.push(this.rackService.updateApiV1RackIdPut(rackId, rack));
      } else {
        // It's a new GUID -> CREATE
        requests.push(this.rackService.createApiV1RackPost(rack));
      }
    });

    // 2. Handle Deletions (Optional but recommended)
    // If an ID was in originalData but is NOT in finalData, call delete
    const finalIds = new Set(finalData.map((r) => r.id.toString()));
    originalData.forEach((oldRack) => {
      if (!finalIds.has(oldRack.id.toString())) {
        requests.push(
          this.rackService.softDeleteApiV1RackSoftIdDelete(
            oldRack.id.toString(),
          ),
        );
      }
    });

    if (requests.length === 0) return;

    // 3. Execute all requests in parallel
    forkJoin(requests)
      .pipe(takeUntil(this.unsubscribe))
      .subscribe({
        next: (results) => {
          console.log('Bulk operation successful:', results);

          // 4. Reset the "Dirty" state
          // We set initialData to the current state so the Save button disables
          this.initialData.set(JSON.stringify(this.layoutData()));

          // Optional: Show a success toast
        },
        error: (err) => {
          console.error('One or more requests failed:', err);
          // Logic for partial failure: usually, you'd reload the data from server
          this.loadData();
        },
      });
  }
  deleteSelected(): void {
    const id = this.selectedRackId();
    if (!id) return;

    this.layoutData.update((items) =>
      items.filter((r) => r.id.toString() !== id),
    );
    this.selectedRackId.set(null);
    this.transformer.nodes([]);
  }

  copySelected(): void {
    const source = this.selectedRack();
    if (!source) return;

    const clonedRack: BasicRackResponseDTO = {
      ...source,
      id: crypto.randomUUID(),
      label: `${source.label} (Copy)`,
      x: source.x || 0 + 20, // Offset so user sees the copy
      y: source.y || 0 + 20,
    };

    this.layoutData.update((items) => [...items, clonedRack]);
    this.selectedRackId.set(clonedRack.id.toString());
  }

  private updateLocalPosition(
    id: string | number,
    newX: number,
    newY: number,
  ): void {
    this.layoutData.update((items) =>
      items.map((item) =>
        item.id.toString() === id.toString()
          ? { ...item, x: newX, y: newY }
          : item,
      ),
    );
  }
  private updateRackProperty(
    id: string,
    patch: Partial<BasicRackResponseDTO>,
  ): void {
    this.layoutData.update((items) =>
      items.map((item) =>
        item.id.toString() === id ? { ...item, ...patch } : item,
      ),
    );

    // Re-render the canvas with the new data
    this.renderRacks(this.layoutData());
  }

  updateWidth(value: string): void {
    const val = parseFloat(value) * this.PIXELS_PER_FOOT;
    if (this.selectedRackId() && !isNaN(val)) {
      this.updateRackProperty(this.selectedRackId()!, { width: val });
    }
  }

  updateDepth(value: string): void {
    const val = parseFloat(value) * this.PIXELS_PER_FOOT;
    if (this.selectedRackId() && !isNaN(val)) {
      this.updateRackProperty(this.selectedRackId()!, { depth: val });
    }
  }

  updateHeight(value: string): void {
    const val = parseFloat(value) * this.PIXELS_PER_FOOT; // This is 3D height, no pixel conversion needed
    if (this.selectedRackId() && !isNaN(val)) {
      this.updateRackProperty(this.selectedRackId()!, { height: val });
    }
  }

  viewSelectedRack(): void {
    const source = this.selectedRack();
    if (!source) return;

    this.router.navigateByUrl(`/editRackMap/${source.id}`);
  }
  updateLabel(newLabel: string): void {
    const id = this.selectedRackId();
    if (!id) return;

    this.layoutData.update((items) =>
      items.map((item) =>
        item.id.toString() === id ? { ...item, label: newLabel } : item,
      ),
    );
  }
  ngOnDestroy() {
    this.unsubscribe.next();
    this.unsubscribe.complete();
  }
}
