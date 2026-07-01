import { computed, Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class PaginatorService {
  private readonly _pageNumber = signal<number>(1);
  pageNumber = computed(() => this._pageNumber());

  private readonly _perPage = signal<number>(10);
  perPage = computed(() => this._perPage());

  private readonly _totalRecordCount = signal<number>(999);
  totalRecordCount = computed(() => this._totalRecordCount());

  totalPageCount = computed(() => {
    return Math.ceil(this.totalRecordCount() / this.perPage());
  });

  readonly pageChanged = signal(0);

  setPageNumber(pageNumber: number) {
    this._pageNumber.set(pageNumber);
  }

  setPerPage(perPage: number) {
    this._perPage.set(perPage);
  }

  setTotalRecordCount(recordCount: number) {
    this._totalRecordCount.set(recordCount);
  }

  incrementPage() {
    if (this.pageNumber() < this.totalPageCount()) {
      console.log(this.pageNumber());
      this._pageNumber.update((val) => val + 1);
      this.pageChanged.update((val) => val + 1);
    }
  }

  decrementPage() {
    if (this.pageNumber() > 1) {
      console.log(this.pageNumber());
      this._pageNumber.update((val) => val - 1);
      this.pageChanged.update((val) => val + 1);
    }
  }

  selectPage(pageNumber: number) {
    if (
      !isNaN(pageNumber) &&
      pageNumber >= 1 &&
      pageNumber <= this.totalPageCount()
    ) {
      this._pageNumber.set(pageNumber);
      this.pageChanged.update((val) => val + 1);
    }
  }
}
