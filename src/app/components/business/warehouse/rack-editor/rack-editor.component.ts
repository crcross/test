import {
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
  BasicShelfResponseDTO,
  RackService,
  ShelfService,
} from '../../../../api';
import { takeUntil } from 'rxjs';
import Konva from 'konva';
import { ActivatedRoute, Router } from '@angular/router';
import { KonvaEditorBase } from '../konva/konva-editor.base';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { HotFieldComponent } from "standards-components";
import { FormControl, FormGroup } from '@angular/forms';
import { ShelfComponent } from "../shelf-editor/shelves/shelves.component";

@Component({
  standalone: true,
  selector: 'app-rack-editor',
  templateUrl: './rack-editor.component.html',
  styleUrls: ['./rack-editor.component.css'],
  imports: [MatIcon, MatTooltip, HotFieldComponent, ShelfComponent],
})
export class RackEditor
  extends KonvaEditorBase<BasicShelfResponseDTO>
  implements OnInit, OnDestroy
{
  // ── Input / Output ───────────────────────────────────
  private _rack!: BasicRackResponseDTO;

  @Input()
  set rack(value: BasicRackResponseDTO) {
    if (value) {
      this._rack = value;
      this.rackChange.emit(value);
      setTimeout(() => {
        this.initCanvas(value.width, value.height);
        this.loadData();
      }, 0);
    }
  }

  get rack(): BasicRackResponseDTO {
    return this._rack;
  }

  @Output() rackChange = new EventEmitter<BasicRackResponseDTO>();
  tableView = new FormGroup({
          tableView: new FormControl(false),
          recordView: new FormControl(false),
          
          mapView: new FormControl(false),
  });
  // ── Services ─────────────────────────────────────────
  private shelfService = inject(ShelfService);
  private rackService = inject(RackService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  // ── Context Menu ─────────────────────────────────────
  contextMenuVisible = signal(false);
  menuPosition = signal({ top: 0, left: 0 });

  // ── Lifecycle ────────────────────────────────────────
  ngOnInit(): void {
    this.loadRouting();
  }
checkState($event: any, controlName: string){
  if(controlName == 'RecordView' && $event){
    this.tableView.controls.tableView.setValue(false);
    this.tableView.controls.mapView.setValue(false);
    this.tableView.controls.recordView.setValue(true);
  } else if(controlName == 'TableView' && $event){
    this.tableView.controls.mapView.setValue(false);
    this.tableView.controls.recordView.setValue(false);
    this.tableView.controls.tableView.setValue(true);
  }
  else if(controlName == 'MapView' && $event){
    this.tableView.controls.tableView.setValue(false);
    this.tableView.controls.recordView.setValue(false);
    this.tableView.controls.mapView.setValue(true);
  }
}
  // ── Routing ──────────────────────────────────────────
  loadRouting(): void {
    this.route.paramMap
      .pipe(takeUntil(this.unsubscribe))
      .subscribe((params) => {
        const rackId = params.get('rackId');

        if (!rackId) {
          this.rack = this.rack;
          return;
        }

        if (+rackId <= 0) {
          this.rack = {
            rackId: 0,
          } as Partial<BasicRackResponseDTO> as BasicRackResponseDTO;
          return;
        }

        this.rackService
          .getByIdApiV1RackIdGet(rackId)
          .pipe(takeUntil(this.unsubscribe))
          .subscribe({
            next: (response) => {
              if (response) this.rack = response.data;
            },
          });
      });
  }

  // ── Data ─────────────────────────────────────────────
  loadData(): void {
    this.shelfService
      .getByRackApiV1ShelfRackIdShelfsGet(this.rack.id)
      .pipe(takeUntil(this.unsubscribe))
      .subscribe((response) => {
        const data = response.data ?? [];
        this.layoutData.set(data);
        this.initialData.set(JSON.stringify(data));
      });
  }

  saveLayout(): void {
    this.shelfService.massUpdateShelvesApiV1ShelfMassUpdatePut
      (this.layoutData())
      .pipe(takeUntil(this.unsubscribe))
      .subscribe(() => {
        this.initialData.set(JSON.stringify(this.layoutData()));
        this.loadData();
      });
  }

  // ── Canvas Render ────────────────────────────────────
  protected renderItems(shelves: BasicShelfResponseDTO[]): void {
    if (!this.layer || !this.rack) return;

    this.clearLayer();
    this.drawBackground(this.rack.width, this.rack.height);
    this.setupBoundaryConstraints(this.rack.width, this.rack.height);
    this.setupContextMenu();

    shelves.forEach((s) => this.createRack(s));

    this.transformer.moveToTop();
    this.layer.batchDraw();
  }

  private createRack(shelf: BasicShelfResponseDTO): void {
    const id = shelf.id.toString();

const group = new Konva.Group({
    id,
    x: shelf.x,
    y: shelf.y,
    width: shelf.width,
    height: shelf.height,
    draggable: true,
    name: 'shelf-node',
  });;
  group.dragBoundFunc((pos: Konva.Vector2d): Konva.Vector2d =>
    this.calculateDragBoundaries(pos, group, this.rack.width, this.rack.height)
  );

    const rect = new Konva.Rect({
      width: shelf.width,
      height: shelf.height,
      fill: id === this.selectedItemId() ? '#4dabf7' : '#339af0',
      stroke: '#1864ab',
      strokeWidth: 2,
    });

    const label = new Konva.Text({
      text: shelf.label,
      width: shelf.width,
      height: shelf.height,
      align: 'center',
      verticalAlign: 'middle',
      fill: 'white',
      listening: false,
    });

    const { dimGroup, updateDims } = this.createDimensionLines(
      shelf.width,
      shelf.height,
    );

    group.add(rect, label, dimGroup);
    this.addItemEvents(group, rect, label, dimGroup, updateDims);
    this.layer.add(group);

    if (id === this.selectedItemId()) this.transformer.nodes([group]);
  }

  // ── Context Menu ─────────────────────────────────────
  private setupContextMenu(): void {
    // Remove previous listener to avoid duplicates on re-render
    this.stage.off('contextmenu');

    this.stage.on('contextmenu', (e) => {
      e.evt.preventDefault();

      const clickedNode =
        e.target.findAncestor('.shelf-node') ||
        (e.target.hasName('shelf-node') ? e.target : null);

      if (clickedNode) {
        const shelfId = clickedNode.id();
        this.selectedItemId.set(shelfId);
        this.transformer.nodes([clickedNode]);
      } else {
        this.selectedItemId.set(null);
        this.transformer.nodes([]);
      }

      const containerRect = this.container().nativeElement.getBoundingClientRect();
      const pointerPos = this.stage.getPointerPosition();

      if (pointerPos) {
        this.contextMenuVisible.set(true);
        this.menuPosition.set({
          top: pointerPos.y,
          left: pointerPos.x,
        });
      }

      this.layer.batchDraw();
    });

    // Hide context menu on stage click
    this.stage.on('click tap', (e) => {
      this.contextMenuVisible.set(false);
    });
  }

  // ── Item Actions ─────────────────────────────────────
  addShelf(): void {
    this.layoutData.update((items) => [
      ...items,
      {
        id: 'NNN' + crypto.randomUUID(),
        label: `NEW-${items.length + 1}`,
        x: 100,
        y: 100,
        width: 100,
        height: 40,
        rotation: 0,
        rack_id: this.rack.id,
        zone: 'Unassigned',
        type: 'Static',
        is_active: true,
       created_by: '',
      created_at: new Date().getDate().toString()
      } as BasicShelfResponseDTO,
    ]);
  }

  copySelected(): void {
    const source = this.selectedItem();
    if (!source) return;

    const copy: BasicShelfResponseDTO = {
      ...source,
      id: 'NNN' + crypto.randomUUID(),
      label: `${source.label} (Copy)`,
      x: (source.x ?? 0) + 20,
      y: (source.y ?? 0) + 20,
    };

    this.layoutData.update((items) => [...items, copy]);
    this.selectedItemId.set(copy.id.toString());
  }

  viewSelectedShelf(): void {
    const source = this.selectedItem();
    if (source) this.router.navigateByUrl(`/editShelfMap/${source.id}`);
  }

   back(): void {
    this.router.navigateByUrl(`/warehouseeditor`);
  }

  // ── Dimension Updates ────────────────────────────────
  updateWidth(value: string): void {
    const val = parseFloat(value) * this.PIXELS_PER_FOOT;
    const id = this.selectedItemId();
    if (id && !isNaN(val)) {
      this.layoutData.update((items) =>
        items.map((i) => (i.id.toString() === id ? { ...i, width: val } : i)),
      );
      this.renderItems(this.layoutData());
    }
  }

  updateHeight(value: string): void {
    const val = parseFloat(value) * this.PIXELS_PER_FOOT;
    const id = this.selectedItemId();
    if (id && !isNaN(val)) {
      this.layoutData.update((items) =>
        items.map((i) => (i.id.toString() === id ? { ...i, height: val } : i)),
      );
      this.renderItems(this.layoutData());
    }
  }

  // ── Rack Growth ──────────────────────────────────────
  checkAndGrowRack(shelfWidth: number, shelfHeight: number): void {
    if (shelfWidth <= this.rack.width && shelfHeight <= this.rack.height) return;

    const updatedRack: BasicRackResponseDTO = {
      ...this.rack,
      width: Math.max(this.rack.width, shelfWidth + 40),
      height: Math.max(this.rack.height, shelfHeight + 40),
    };

    this.rackService
      .updateApiV1RackIdPut(this.rack.id.toString(), updatedRack)
      .pipe(takeUntil(this.unsubscribe))
      .subscribe({
        next: () => this.renderItems(this.layoutData()),
        error: (err) => console.error('Failed to grow rack bounds:', err),
      });
  }
}