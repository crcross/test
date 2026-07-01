import { Injectable, Injector } from '@angular/core';
import {
  lastValueFrom,
  filter,
  merge,
  fromEvent,
  map,
  Observable,
  startWith,
} from 'rxjs';
import { OFFLINE_ACTION_MAP, OfflineActionKey } from '../../../constants/offline-task';

export interface OfflineTask {
  actionKey: OfflineActionKey;
  data: any;
  label: string;
  timestamp: Date;
}

@Injectable({ providedIn: 'root' })
export class NetworkService {
  private readonly CACHE_KEY = 'offline_queue';

  public online$: Observable<boolean>;

  constructor(private injector: Injector) {
    this.online$ = merge(
      fromEvent(window, 'online').pipe(map(() => true)),
      fromEvent(window, 'offline').pipe(map(() => false)),
    ).pipe(
      // This is the magic line. It tells the stream
      // exactly what to be the second the app loads.
      startWith(navigator.onLine),
    );

    this.online$.pipe(filter((isOnline) => isOnline === true)).subscribe(() => {
      this.sync();
    });
    // // Listen for back-to-online status
    // merge(
    //   fromEvent(window, 'online').pipe(map(() => true)),
    //   fromEvent(window, 'offline').pipe(map(() => false))
    // ).pipe(filter(online => online))
    //  .subscribe(() => this.sync());
  }

  pushToOfflineQueue(task: OfflineTask) {
    const queue = this.getQueue();
    queue.push(task);
    localStorage.setItem(this.CACHE_KEY, JSON.stringify(queue));
  }

  getQueue(): OfflineTask[] {
    return JSON.parse(localStorage.getItem(this.CACHE_KEY) || '[]');
  }

  async sync() {
    const queue = this.getQueue();
    if (queue.length === 0) return;

    // Use a copy to iterate so we can clear correctly
    const itemsToProcess = [...queue];

    for (const task of itemsToProcess) {
      const executor = OFFLINE_ACTION_MAP[task.actionKey];

      if (executor) {
        try {
          // Pass the injector and data to the constant's function
          await lastValueFrom(executor(this.injector, task.data));

          // Successfully synced, remove it from the stored list
          this.removeFromQueue(task);
        } catch (err) {
          console.error(`Sync failed for: ${task.label}`, err);
          // Stop the loop if a request fails to prevent out-of-order errors
          break;
        }
      }
    }
  }

  private removeFromQueue(task: OfflineTask) {
    let queue = this.getQueue();
    queue = queue.filter(
      (item) => item.label !== task.label || item.timestamp !== task.timestamp,
    );
    // Pro-tip: Add a 'uniqueId' to the OfflineTask interface for better filtering
    localStorage.setItem(this.CACHE_KEY, JSON.stringify(queue));
  }
}
