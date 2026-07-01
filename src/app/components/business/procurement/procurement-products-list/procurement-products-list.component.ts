import { Component, computed, inject, OnInit } from '@angular/core';
import { BasicCanopyProductResponseDTO } from '../../../../api';
import { CanopyProductHelperService } from '../../../../services/business/order/canopy-product-helper.service';
import { OrderHelperService } from '../../../../services/business/order/order-helper.service';
import { FormsModule } from '@angular/forms';
import { forkJoin, take, tap } from 'rxjs';
import { SearchBarComponent } from 'standards-components';
import { PaginatorComponent } from 'standards-components';
import { ProductApiParams } from '../../../../models/api_request/procurement/product';

@Component({
  selector: 'app-procurement-products-list',
  templateUrl: './procurement-products-list.component.html',
  styleUrls: ['./procurement-products-list.component.css'],
  imports: [FormsModule, SearchBarComponent, PaginatorComponent],
})
export class ProcurementProductsListComponent implements OnInit {
  searchTerm: string = '';
  pageNumber: number = 1;
  perPage: number = 10;
  categoryCodes: number[] = [];
  mainCategoryCodes: number[] = [];
  filterToggle: boolean = false;
  selectedFiltersCount: number = 0;

  apiParams: ProductApiParams = {} as ProductApiParams;

  private orderHelperService = inject(OrderHelperService);
  private productHelperService = inject(CanopyProductHelperService);

  cart = this.orderHelperService.cart;
  products = this.productHelperService.products;
  productCategories = this.productHelperService.productCategories;
  productMainCategories = this.productHelperService.productMainCategories;
  productFilters = this.productHelperService.productFilters;

  /* 
  key: string; // combo of entity and primary key field for uniqueness
  title: string; // title of filter
  field_label_key: string; // key for loop to use for displaying the records
  value_key: string; // key for selecting the id of record
  values: any[]; // list of values
 */

  ngOnInit() {
    if (this.products().total === 0) {
      this.loadAll();
    }
  }

  addToCart(product: BasicCanopyProductResponseDTO) {
    this.orderHelperService.addToCart(product);
  }

  loadAll() {
    forkJoin({
      _products: this.productHelperService.getProducts(true),
      _productCategories: this.productHelperService.getProductCategories(true),
      _productMainCategories:
        this.productHelperService.getProductMainCategories(true),
    })
      .pipe(take(1))
      .subscribe();
  }

  loadProducts() {
    console.log('Fetching....', this.apiParams);
    this.productHelperService
      .getProducts(true, this.apiParams)
      .pipe(take(1))
      .subscribe();
  }

  pageChange(pageNumber: number) {
    this.pageNumber = pageNumber;
    const currentParams = this.apiParams;
    this.apiParams = { ...currentParams, page: pageNumber };
    this.loadProducts();
  }

  onSearch(search: string) {
    this.searchTerm = search;
    const currentParams = this.apiParams;
    this.apiParams = { ...currentParams, search: search };
    this.loadProducts();
  }

  onPerPageChange(perPage: number) {
    this.perPage = perPage;
    const currentParams = this.apiParams;
    this.apiParams = { ...currentParams, perPage: perPage };
    this.loadProducts();
  }

  onRefresh(flag: boolean) {
    if (flag) {
      this.searchTerm = '';
      this.loadAll();
    }
  }

  toggleFilter(event?: MouseEvent) {
    if (event) {
      event.stopPropagation();
    }
    this.filterToggle = !this.filterToggle;
  }

  applyFilters(filters: Record<string, any[]>) {
    this.pageNumber = 1;
    this.categoryCodes = filters['category_id'] ?? [];
    this.mainCategoryCodes = filters['main_category_id'] ?? [];

    const currentParams = this.apiParams;
    this.apiParams = {
      ...currentParams,
      categoryCode: this.categoryCodes,
      mainCategoryCode: this.mainCategoryCodes,
    };
    this.loadProducts();
  }

  getTotalSelectedCount(count: number) {
    this.selectedFiltersCount = count;
  }

  clickedOutside() {
    this.filterToggle = false;
  }
}
