// drag-drop.service.ts
import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class DragAndDropService {
  private draggedItemSource = new BehaviorSubject<any>(null);
  draggedItem$ = this.draggedItemSource.asObservable();

  setDraggedItem(item: any) {
    this.draggedItemSource.next(item);
  }

  clearDraggedItem() {
    this.draggedItemSource.next(null);
  }
}
