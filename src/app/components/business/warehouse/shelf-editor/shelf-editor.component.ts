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
import {
  BasicBinResponseDTO,
  BasicShelfResponseDTO,
  BinService,
  ShelfService,
} from '../../../../api';
import { takeUntil } from 'rxjs';
import Konva from 'konva';
import { ActivatedRoute, Router } from '@angular/router';
import { KonvaEditorBase } from '../konva/konva-editor.base';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { FormControl, FormGroup } from '@angular/forms';
import { HotFieldComponent } from "standards-components";

@Component({
  standalone: true,
  selector: 'app-shelf-editor',
  templateUrl: './shelf-editor.component.html',
  styleUrls: ['./shelf-editor.component.css'],
  imports: [MatIcon, MatTooltip, HotFieldComponent],
})
export class ShelfEditor
  extends KonvaEditorBase<BasicBinResponseDTO>
  implements OnInit, OnDestroy
{
  // ── Input / Output ───────────────────────────────────
  private _shelf!: BasicShelfResponseDTO;

  @Input()
  set shelf(value: BasicShelfResponseDTO) {
    if (value) {
      this._shelf = value;
      this.shelfChange.emit(value);
      setTimeout(() => {
        this.initCanvas(value.width, value.height);
        this.loadData();
      }, 0);
    }
  }

  get shelf(): BasicShelfResponseDTO {
    return this._shelf;
  }

  @Output() shelfChange = new EventEmitter<BasicShelfResponseDTO>();

  // ── Services ─────────────────────────────────────────
  private binService = inject(BinService);
  private shelfService = inject(ShelfService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  // ── Context Menu ─────────────────────────────────────
  contextMenuVisible = signal(false);
  menuPosition = signal({ top: 0, left: 0 });
  tableView = new FormGroup({
          tableView: new FormControl(false),
  });
  // ── Lifecycle ────────────────────────────────────────
  ngOnInit(): void {
    this.loadRouting();
  }

  // ── Routing ──────────────────────────────────────────
  loadRouting(): void {
    this.route.paramMap
      .pipe(takeUntil(this.unsubscribe))
      .subscribe((params) => {
        const shelfId = params.get('shelfId');

        if (!shelfId) {
          this.shelf = this.shelf;
          return;
        }

        if (+shelfId <= 0) {
          this.shelf = {
            shelfId: 0,
          } as Partial<BasicShelfResponseDTO> as BasicShelfResponseDTO;
          return;
        }

        this.shelfService
          .getByIdApiV1ShelfIdGet(shelfId)
          .pipe(takeUntil(this.unsubscribe))
          .subscribe({
            next: (response) => {
              if (response) this.shelf = response.data;
            },
          });
      });
  }

  // ── Data ─────────────────────────────────────────────
  loadData(): void {
    this.binService
      .getByShelfApiV1BinShelfIdBinsGet(this.shelf.id.toString())
      .pipe(takeUntil(this.unsubscribe))
      .subscribe((response) => {
        const data = response.data ?? [];
        this.layoutData.set(data);
        this.initialData.set(JSON.stringify(data));
      });
  }

  saveLayout(): void {
    this.binService
      .massUpdateShelvesApiV1BinMassUpdatePut(this.layoutData())
      .pipe(takeUntil(this.unsubscribe))
      .subscribe(() => {
        this.initialData.set(JSON.stringify(this.layoutData()));
        this.loadData();
      });
  }

  // ── Canvas Render ────────────────────────────────────
  protected renderItems(bins: BasicBinResponseDTO[]): void {
    if (!this.layer || !this.shelf) return;

    this.clearLayer();
    this.drawBackground(this.shelf.width, this.shelf.height);
    this.setupBoundaryConstraints(this.shelf.width, this.shelf.height);
    this.setupContextMenu();

    bins.forEach((b) => this.createBin(b));

    this.transformer.moveToTop();
    this.layer.batchDraw();
  }

  private createBin(bin: BasicBinResponseDTO): void {
    const id = bin.id.toString();

    const group = new Konva.Group({
      id,
      x: bin.x,
      y: bin.y,
      width: bin.width,
      height: bin.height,
      draggable: true,
      name: 'bin-node',
    });

    group.dragBoundFunc((pos: Konva.Vector2d): Konva.Vector2d =>
      this.calculateDragBoundaries(pos, group, this.shelf.width, this.shelf.height)
    );

    const rect = new Konva.Rect({
      width: bin.width,
      height: bin.height,
      fill: id === this.selectedItemId() ? '#4dabf7' : '#339af0',
      stroke: '#1864ab',
      strokeWidth: 2,
    });

    const label = new Konva.Text({
      text: bin.label,
      width: bin.width,
      height: bin.height,
      align: 'center',
      verticalAlign: 'middle',
      fill: 'white',
      listening: false,
    });

    const { dimGroup, updateDims } = this.createDimensionLines(
      bin.width,
      bin.height,
    );

    group.add(rect, label, dimGroup);
    this.addItemEvents(group, rect, label, dimGroup, updateDims);
    this.layer.add(group);

    if (id === this.selectedItemId()) this.transformer.nodes([group]);
  }

  // ── Context Menu ─────────────────────────────────────
  private setupContextMenu(): void {
    this.stage.off('contextmenu');

    this.stage.on('contextmenu', (e) => {
      e.evt.preventDefault();

      const clickedNode =
        e.target.findAncestor('.bin-node') ||
        (e.target.hasName('bin-node') ? e.target : null);

      if (clickedNode) {
        this.selectedItemId.set(clickedNode.id());
        this.transformer.nodes([clickedNode]);
      } else {
        this.selectedItemId.set(null);
        this.transformer.nodes([]);
      }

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

    this.stage.on('click tap', () => {
      this.contextMenuVisible.set(false);
    });
  }

  // ── Item Actions ─────────────────────────────────────
  addBin(): void {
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
        shelf_id: this.shelf.id.toString(),
        zone: 'Unassigned',
        type: 'Static',
        is_active: true,
created_by: '',
      created_at: new Date().getDate().toString()
      } as BasicBinResponseDTO,
    ]);
  }

  copySelected(): void {
    const source = this.selectedItem();
    if (!source) return;

    const copy: BasicBinResponseDTO = {
      ...source,
      id: 'NNN' + crypto.randomUUID(),
      label: `${source.label} (Copy)`,
      x: (source.x ?? 0) + 20,
      y: (source.y ?? 0) + 20,
    };

    this.layoutData.update((items) => [...items, copy]);
    this.selectedItemId.set(copy.id.toString());
  }
   back(): void {
    const source = this.selectedItem();
    if (source) this.router.navigateByUrl(`/editRackMap/${this.shelf.rack_id}`);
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

  // ── Shelf Growth ─────────────────────────────────────
  checkAndGrowShelf(binWidth: number, binHeight: number): void {
    if (binWidth <= this.shelf.width && binHeight <= this.shelf.height) return;

    const updatedShelf: BasicShelfResponseDTO = {
      ...this.shelf,
      width: Math.max(this.shelf.width, binWidth + 40),
      height: Math.max(this.shelf.height, binHeight + 40),
    };

    this.shelfService
      .updateApiV1ShelfIdPut(this.shelf.id.toString(), updatedShelf)
      .pipe(takeUntil(this.unsubscribe))
      .subscribe({
        next: () => this.renderItems(this.layoutData()),
        error: (err) => console.error('Failed to grow shelf bounds:', err),
      });
  }
}