import { DatePipe } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { PeopleResponseDTO, TimeOffRequestResponseDTO } from '../../../../api';
import { TimeOffRequestMapper } from '../../../../models/mapping/time_off/time-off-request.mapper';
import { TimeOffReviewHelperService } from '../../../../services/business/time_off/time-off-review-helper.service';
import { UserHelperService } from 'standards-components';
import { EmployeeHelperService } from '../../../../services/base/people/employee-helper.service';
import { TimeOffCategoryHelperService } from '../../../../services/business/time_off/time-off-category-helper.service';
import { PaginatorComponent } from 'standards-components';
import { NavItemService } from 'standards-components';
import { SearchBarComponent } from 'standards-components';
import { LoadingService } from 'standards-components';
import { take } from 'rxjs';

@Component({
  selector: 'app-pto-review',
  templateUrl: './pto.review.component.html',
  imports: [DatePipe, PaginatorComponent, SearchBarComponent],
})
export class PtoReviewComponent implements OnInit {
  private userHelperService = inject(UserHelperService);
  private employeeHelperService = inject(EmployeeHelperService);
  private timeOffCategoryHelperService = inject(TimeOffCategoryHelperService);
  private timeOffReviewHelperService = inject(TimeOffReviewHelperService);
  private navigationService = inject(NavItemService);
  private loadingService = inject(LoadingService);

  employee = this.userHelperService.loggedInEmployee;
  requests = this.employeeHelperService.loggedInEmployeeReviews;

  ngOnInit(): void {
    this.timeOffCategoryHelperService.initializeCategories();
    this.employeeHelperService.loadLoggedInEmployeeData();
  }

  getFullName(person_record: PeopleResponseDTO) {
    return `${person_record.first_name} ${person_record.last_name}`;
  }

  selectReview(review_id: string) {
    this.navigationService.goToUrl(`time-off/reviews/${review_id}`);
  }

  onPageChange(pageNumber: number) {
    const arg = {
      page_no: pageNumber,
      per_page: this.requests().perPage,
      search: '',
    };
    this.loadingService.setLoadingSpinner(true);
    this.employeeHelperService
      .loadLoggedInEmployeeReviewsFromApi(
        true,
        arg.page_no,
        arg.per_page,
        arg.search,
      )
      .pipe(take(1))
      .subscribe({
        next: () => this.loadingService.setLoadingSpinner(false),
        error: () => this.loadingService.setLoadingSpinner(false),
      });
  }

  searchReviews(search: string) {
    const arg = {
      page_no: 1,
      per_page: 10,
      search: search,
    };
    this.loadingService.setLoadingSpinner(true);
    this.employeeHelperService
      .loadLoggedInEmployeeReviewsFromApi(
        true,
        arg.page_no,
        arg.per_page,
        arg.search,
      )
      .pipe(take(1))
      .subscribe({
        next: () => this.loadingService.setLoadingSpinner(false),
        error: () => this.loadingService.setLoadingSpinner(false),
      });
  }

  // openReviewForm(request: TimeOffRequestResponseDTO, employee_name: string) {
  //   // console.log(request);
  //   const reviewDto = TimeOffRequestMapper.toWriteDTO(request!);
  //   this.timeOffReviewHelperService.openReviewForm(
  //     request.id,
  //     reviewDto,
  //     employee_name
  //   );
  // }
}
