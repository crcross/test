import {
  computed, Directive, effect, ElementRef,
  OnDestroy, signal, viewChild,
} from '@angular/core';
import Konva from 'konva';
import { Subject } from 'rxjs';

@Directive()
export abstract class KonvaEditorBase<T extends {
  id: string | number;
  x?: number;
  y?: number;
  width: number;
  height: number;
  label: string;
  rotation?: number;
}> implements OnDestroy {

  // ── Shared Signals ───────────────────────────────────
  layoutData = signal<T[]>([]);
  initialData = signal<string>('');
  isDirty = computed(() => JSON.stringify(this.layoutData()) !== this.initialData());
  selectedItemId = signal<string | null>(null);
  selectedItem = computed(() =>
    this.layoutData().find(i => i.id.toString() === this.selectedItemId()) ?? null
  );
  zoomLevel = signal<number>(100);

  // ── Konva Internals ──────────────────────────────────
  protected stage!: Konva.Stage;
  protected layer!: Konva.Layer;
  protected transformer!: Konva.Transformer;
  protected container = viewChild.required<ElementRef>('container');
  protected unsubscribe = new Subject<void>();

  readonly gridSize = 20;
  readonly PIXELS_PER_FOOT = 20;

  // Tracks last valid position per item id to snap back on overlap
  private lastValidPositions = new Map<string, { x: number; y: number }>();

  constructor() {
    effect(() => {
      const items = this.layoutData();
      if (this.layer) this.renderItems(items);
    });
  }

  // ── Abstract ─────────────────────────────────────────
  protected abstract renderItems(items: T[]): void;
  abstract loadData(): void;
  abstract saveLayout(): void;

  // ── Canvas Init ──────────────────────────────────────
  protected initCanvas(boundsWidth?: number, boundsHeight?: number): void {
    const el = this.container().nativeElement;
    const width = el.offsetWidth || el.clientWidth || 800;
    const height = el.offsetHeight || el.clientHeight || 600;

    if (this.stage) this.stage.destroy();

    this.stage = new Konva.Stage({ container: el, width, height, draggable: true });
    this.layer = new Konva.Layer();
    this.stage.add(this.layer);

    this.transformer = new Konva.Transformer({
      rotateEnabled: true,
      anchorSize: 10,
      anchorStroke: '#5e95cd',
      anchorFill: '#ffffff',
      anchorCornerRadius: 3,
      borderStroke: '#5e95cd',
      borderDash: [4, 4],
      ignoreStroke: true,
      padding: 3,
      // boundBoxFunc is set per-render in setupBoundaryConstraints
    });
    this.layer.add(this.transformer);

    this.stage.on('wheel', (e) => this.handleWheelZoom(e));
    this.stage.on('click tap', (e) => {
      if (e.target === this.stage) {
        this.transformer.nodes([]);
        this.selectedItemId.set(null);
        this.layer.batchDraw();
      }
    });

    window.addEventListener('resize', () => {
      this.stage.width(el.offsetWidth || el.clientWidth);
      this.stage.height(el.offsetHeight || el.clientHeight);
      this.stage.batchDraw();
    });

    if (boundsWidth && boundsHeight) {
      setTimeout(() => this.zoomToFit(boundsWidth, boundsHeight), 100);
    }
  }

  // ── Zoom ─────────────────────────────────────────────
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
    const finalScale = Math.max(0.05, Math.min(newScale, 5));

    this.stage.scale({ x: finalScale, y: finalScale });
    this.stage.position({
      x: pointer.x - mousePointTo.x * finalScale,
      y: pointer.y - mousePointTo.y * finalScale,
    });
    this.stage.batchDraw();
    this.zoomLevel.set(Math.round(finalScale * 100));
  }

  zoomIn(): void { this.handleManualZoom(1.2); }
  zoomOut(): void { this.handleManualZoom(0.8); }

  resetZoom(): void {
    this.stage.scale({ x: 1, y: 1 });
    this.stage.position({ x: 0, y: 0 });
    this.stage.batchDraw();
    this.zoomLevel.set(100);
  }

  zoomToFit(contentW: number, contentH: number): void {
    if (!this.stage) return;
    const padding = 60;
    const scale = Math.min(
      (this.stage.width() - padding) / contentW,
      (this.stage.height() - padding) / contentH,
    );
    this.stage.scale({ x: scale, y: scale });
    this.stage.position({
      x: (this.stage.width() - contentW * scale) / 2,
      y: (this.stage.height() - contentH * scale) / 2,
    });
    this.stage.batchDraw();
    this.zoomLevel.set(Math.round(scale * 100));
  }

  private handleManualZoom(factor: number): void {
    const oldScale = this.stage.scaleX();
    const newScale = Math.min(Math.max(oldScale * factor, 0.05), 5);
    const center = { x: this.stage.width() / 2, y: this.stage.height() / 2 };
    const relatedPoint = {
      x: (center.x - this.stage.x()) / oldScale,
      y: (center.y - this.stage.y()) / oldScale,
    };
    this.stage.scale({ x: newScale, y: newScale });
    this.stage.position({
      x: center.x - relatedPoint.x * newScale,
      y: center.y - relatedPoint.y * newScale,
    });
    this.stage.batchDraw();
    this.zoomLevel.set(Math.round(newScale * 100));
  }

  // ── Canvas Helpers ───────────────────────────────────
  protected clearLayer(): void {
    this.transformer.nodes([]);
    this.layer.removeChildren();
    this.layer.add(this.transformer);
    this.lastValidPositions.clear();
  }

  protected drawBackground(w: number, h: number): void {
    // Grid pattern
    const gridGroup = new Konva.Group({ listening: false });
    const gridSpacing = this.gridSize;
    const gridColor = 'rgba(0,0,0,0.06)';

    for (let x = 0; x <= w; x += gridSpacing) {
      gridGroup.add(new Konva.Line({
        points: [x, 0, x, h],
        stroke: gridColor,
        strokeWidth: 1,
      }));
    }
    for (let y = 0; y <= h; y += gridSpacing) {
      gridGroup.add(new Konva.Line({
        points: [0, y, w, y],
        stroke: gridColor,
        strokeWidth: 1,
      }));
    }

    // Boundary outline
    const outline = new Konva.Rect({
      x: 0, y: 0, width: w, height: h,
      fill: '#f8f9fa',
      stroke: '#5e95cd',
      strokeWidth: 2,
      dash: [10, 5],
      listening: false,
    });

    // Dimension annotations
    const dims = new Konva.Group({ listening: false });

    // Width arrow line
    dims.add(new Konva.Arrow({
      points: [0, -24, w, -24],
      stroke: '#5e95cd',
      strokeWidth: 1.5,
      fill: '#5e95cd',
      pointerLength: 6,
      pointerWidth: 5,
      pointerAtBeginning: true,
    }));
    dims.add(new Konva.Text({
      text: `${(w / this.PIXELS_PER_FOOT).toFixed(1)} ft`,
      x: w / 2 - 18,
      y: -38,
      fill: '#5e95cd',
      fontSize: 11,
      fontStyle: 'bold',
      fontFamily: 'monospace',
    }));

    // Height arrow line
    dims.add(new Konva.Arrow({
      points: [-24, 0, -24, h],
      stroke: '#5e95cd',
      strokeWidth: 1.5,
      fill: '#5e95cd',
      pointerLength: 6,
      pointerWidth: 5,
      pointerAtBeginning: true,
    }));
    dims.add(new Konva.Text({
      text: `${(h / this.PIXELS_PER_FOOT).toFixed(1)} ft`,
      x: -52,
      y: h / 2 - 6,
      fill: '#5e95cd',
      fontSize: 11,
      fontStyle: 'bold',
      fontFamily: 'monospace',
    }));

    this.layer.add(gridGroup, outline, dims);
  }

  protected createDimensionLines(w: number, h: number) {
    const group = new Konva.Group({ visible: false, listening: false });

    const wArrow = new Konva.Arrow({
      stroke: '#ff5722', fill: '#ff5722', points: [4,4,4,4],
      strokeWidth: 1, pointerLength: 5,
      pointerWidth: 4, pointerAtBeginning: true,
    });
    const wText = new Konva.Text({
      fontSize: 10, fill: '#ff5722',
      fontFamily: 'monospace', fontStyle: 'bold',
    });
    const hArrow = new Konva.Arrow({
      stroke: '#ff5722', fill: '#ff5722', points: [4,4,4,4],
      strokeWidth: 1, pointerLength: 5,
      pointerWidth: 4, pointerAtBeginning: true,
    });
    const hText = new Konva.Text({
      fontSize: 10, fill: '#ff5722',
      fontFamily: 'monospace', fontStyle: 'bold',
    });

    const update = (nW: number, nH: number) => {
      wArrow.points([0, -14, nW, -14]);
      wText.setAttrs({
        x: nW / 2 - 15, y: -24,
        text: `${(nW / this.PIXELS_PER_FOOT).toFixed(1)} ft`,
      });
      hArrow.points([-14, 0, -14, nH]);
      hText.setAttrs({
        x: -44, y: nH / 2 - 6,
        text: `${(nH / this.PIXELS_PER_FOOT).toFixed(1)} ft`,
      });
    };

    update(w, h);
    group.add(wArrow, wText, hArrow, hText);
    return { dimGroup: group, updateDims: update };
  }

  // ── Boundary Constraints ─────────────────────────────

  // Clamps resize to boundary — shapes cannot grow beyond bounds
protected setupBoundaryConstraints(boundsW: number, boundsH: number): void {
  this.transformer.boundBoxFunc((oldBox, newBox) => {

    const transform = this.layer.getAbsoluteTransform();
    const absOrigin = transform.point({ x: 0, y: 0 });
    const absMax = transform.point({ x: boundsW, y: boundsH });

    let { x, y, width, height, rotation } = newBox;

    // Which anchor is being dragged determines which edge is "fixed"
    // We only clamp the moving edge — never touch the opposite edge

    // Right edge overflow
    if (x + width > absMax.x) {
      width = absMax.x - x;
    }
    // Bottom edge overflow
    if (y + height > absMax.y) {
      height = absMax.y - y;
    }
    // Left edge overflow — fix x, adjust width to compensate
    if (x < absOrigin.x) {
      width = width - (absOrigin.x - x);
      x = absOrigin.x;
    }
    // Top edge overflow — fix y, adjust height to compensate
    if (y < absOrigin.y) {
      height = height - (absOrigin.y - y);
      y = absOrigin.y;
    }

    // Only reject if the result is too small — never reject just because of boundary
    if (width < this.gridSize || height < this.gridSize) return oldBox;

    return { x, y, width, height, rotation };
  });
}

  // Clamps drag to boundary
  protected calculateDragBoundaries(
    pos: Konva.Vector2d,
    group: Konva.Group,
    boundsW: number,
    boundsH: number,
  ): Konva.Vector2d {
    const transform = this.layer.getAbsoluteTransform().copy().invert();
    const local = transform.point(pos);
    const lx = Math.max(0, Math.min(local.x, boundsW - group.width() * group.scaleX()));
    const ly = Math.max(0, Math.min(local.y, boundsH - group.height() * group.scaleY()));
    return this.layer.getAbsoluteTransform().point({ x: lx, y: ly });
  }

  // ── Overlap Detection ────────────────────────────────
  private getItemBounds(group: Konva.Group): { x: number; y: number; w: number; h: number } {
    return {
      x: group.x(),
      y: group.y(),
      w: group.width() * group.scaleX(),
      h: group.height() * group.scaleY(),
    };
  }

  private overlaps(a: { x: number; y: number; w: number; h: number },
                   b: { x: number; y: number; w: number; h: number },
                   tolerance = 2): boolean {
    return (
      a.x + tolerance < b.x + b.w &&
      a.x + a.w - tolerance > b.x &&
      a.y + tolerance < b.y + b.h &&
      a.y + a.h - tolerance > b.y
    );
  }

  private hasOverlapWithOthers(movingGroup: Konva.Group): boolean {
    const movingBounds = this.getItemBounds(movingGroup);
    const siblings = this.layer.getChildren(
      node => node instanceof Konva.Group &&
               node.id() !== movingGroup.id() &&
               node !== this.transformer
    ) as Konva.Group[];

    return siblings.some(sibling => this.overlaps(movingBounds, this.getItemBounds(sibling)));
  }

  // ── Item Events ──────────────────────────────────────
  protected addItemEvents(
    group: Konva.Group,
    rect: Konva.Rect,
    label: Konva.Text,
    dims: Konva.Group,
    updateDims: (w: number, h: number) => void,
  ): void {
    // Store initial valid position
    this.lastValidPositions.set(group.id(), { x: group.x(), y: group.y() });

    // ── Hover ──
    group.on('mouseenter', () => {
      if (group.id() !== this.selectedItemId()) {
        rect.strokeWidth(2.5);
        rect.stroke('#5e95cd');
      }
      dims.visible(true);
      this.layer.batchDraw();
    });

    group.on('mouseleave', () => {
      if (group.id() !== this.selectedItemId()) {
        rect.strokeWidth(2);
        rect.stroke('#1864ab');
      }
      dims.visible(false);
      this.layer.batchDraw();
    });

    // ── Selection ──
    group.on('click tap', (e) => {
      e.cancelBubble = true;

      // Deselect previous
      const prevId = this.selectedItemId();
      if (prevId && prevId !== group.id()) {
        const prevGroup = this.layer.findOne(`#${prevId}`) as Konva.Group | undefined;
        const prevRect = prevGroup?.findOne('Rect') as Konva.Rect | undefined;
        if (prevRect) {
          prevRect.fill('#339af0');
          prevRect.stroke('#1864ab');
          prevRect.strokeWidth(2);
          prevRect.shadowEnabled(false);
        }
      }

      this.selectedItemId.set(group.id());
      this.transformer.nodes([group]);

      // Selected state visuals
      rect.fill('#4dabf7');
      rect.stroke('#5e95cd');
      rect.strokeWidth(2.5);
      rect.shadowColor('#5e95cd');
      rect.shadowBlur(12);
      rect.shadowOpacity(0.5);
      rect.shadowEnabled(true);

      this.layer.batchDraw();
    });

    // ── Drag: store last valid on dragstart ──
    group.on('dragstart', () => {
      this.lastValidPositions.set(group.id(), { x: group.x(), y: group.y() });
    });

    // ── Drag: live overlap highlight ──
    group.on('dragmove', () => {
      if (this.hasOverlapWithOthers(group)) {
        rect.stroke('#e11d48');
        rect.strokeWidth(2.5);
        rect.shadowColor('#e11d48');
        rect.shadowBlur(10);
        rect.shadowOpacity(0.6);
        rect.shadowEnabled(true);
      } else {
        // Restore selected or normal appearance
        const isSelected = group.id() === this.selectedItemId();
        rect.stroke(isSelected ? '#5e95cd' : '#1864ab');
        rect.strokeWidth(isSelected ? 2.5 : 2);
        rect.shadowColor(isSelected ? '#5e95cd' : 'transparent');
        rect.shadowBlur(isSelected ? 12 : 0);
        rect.shadowOpacity(isSelected ? 0.5 : 0);
        rect.shadowEnabled(isSelected);
      }
      this.layer.batchDraw();
    });

    // ── Drag end: snap back if overlapping ──
    group.on('dragend', () => {
      if (this.hasOverlapWithOthers(group)) {
        const last = this.lastValidPositions.get(group.id());
        if (last) {
          group.position(last);
          // Restore appearance
          const isSelected = group.id() === this.selectedItemId();
          rect.stroke(isSelected ? '#5e95cd' : '#1864ab');
          rect.strokeWidth(isSelected ? 2.5 : 2);
          rect.shadowEnabled(isSelected);
        }
      } else {
        this.lastValidPositions.set(group.id(), { x: group.x(), y: group.y() });
        this.updateLocalPosition(group.id(), group.x(), group.y());
      }
      this.layer.batchDraw();
    });

    // ── Transform live ──
    group.on('transform', () => {
      updateDims(group.width() * group.scaleX(), group.height() * group.scaleY());
    });

    // ── Transform end: snap to grid, update state ──
    group.on('transformend', () => {
      const nW = Math.round((group.width() * group.scaleX()) / this.gridSize) * this.gridSize;
      const nH = Math.round((group.height() * group.scaleY()) / this.gridSize) * this.gridSize;

      group.setAttrs({ width: nW, height: nH, scaleX: 1, scaleY: 1 });
      rect.size({ width: nW, height: nH });
      label.size({ width: nW, height: nH });
      updateDims(nW, nH);

      // Update last valid position after transform
      this.lastValidPositions.set(group.id(), { x: group.x(), y: group.y() });
      this.updateLocalSize(group.id(), nW, nH, group.rotation());
      this.layer.batchDraw();
    });
  }

  // ── Shared State Mutations ───────────────────────────
  updateLocalPosition(id: string | number, x: number, y: number): void {
    this.layoutData.update(items =>
      items.map(i => i.id.toString() === id.toString() ? { ...i, x, y } : i)
    );
  }

  updateLocalSize(id: string, w: number, h: number, rotation: number): void {
    this.layoutData.update(items =>
      items.map(i => i.id.toString() === id ? { ...i, width: w, height: h, rotation } : i)
    );
  }

  updateLabel(newLabel: string): void {
    const id = this.selectedItemId();
    if (!id) return;
    this.layoutData.update(items =>
      items.map(i => i.id.toString() === id ? { ...i, label: newLabel } : i)
    );
  }

  deleteSelected(): void {
    const id = this.selectedItemId();
    if (!id) return;
    this.lastValidPositions.delete(id);
    this.layoutData.update(items => items.filter(i => i.id.toString() !== id));
    this.selectedItemId.set(null);
    this.transformer.nodes([]);
  }

  ngOnDestroy(): void {
    this.unsubscribe.next();
    this.unsubscribe.complete();
    if (this.stage) this.stage.destroy();
  }
}