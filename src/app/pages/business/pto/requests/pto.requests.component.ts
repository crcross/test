import { DatePipe, NgClass } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { TimeOffRequestHelperService } from '../../../../services/business/time_off/time-off-request-helper.service';
import {
  TimeOffRequestResponseDTO,
  TimeOffRequestStatus,
} from '../../../../api';
import { TimeOffRequestMapper } from '../../../../models/mapping/time_off/time-off-request.mapper';
import { CalendarEvent } from '../../../../components/calendar/calendar.component';
import { EmployeeHelperService } from '../../../../services/base/people/employee-helper.service';
import { UserHelperService } from 'standards-components';
import { HasScopeDirective } from 'standards-components';
import { TimeOffBalanceHelperService } from '../../../../services/business/time_off/time-off-balance-helper.service';
import { TimeOffReviewHelperService } from '../../../../services/business/time_off/time-off-review-helper.service';
import { LoadingService } from 'standards-components';
import { TimeOffCategoryHelperService } from '../../../../services/business/time_off/time-off-category-helper.service';
import { SnackbarHelperService } from 'standards-components';
import { PaginatorComponent } from 'standards-components';
import { NavItemService } from 'standards-components';
import { SearchBarComponent } from 'standards-components';
import { take } from 'rxjs';

@Component({
  selector: 'app-pto-requests',
  templateUrl: './pto.requests.component.html',
  imports: [NgClass, DatePipe, PaginatorComponent, SearchBarComponent],
})
export class PtoRequestsComponent implements OnInit {
  private userHelperService = inject(UserHelperService);
  private timeOffRequestHelperService = inject(TimeOffRequestHelperService);
  private employeeHelperService = inject(EmployeeHelperService);
  private timeOffCategoryHelperService = inject(TimeOffCategoryHelperService);
  private navigationService = inject(NavItemService);
  private loadingService = inject(LoadingService);

  employee = this.userHelperService.loggedInEmployee;
  requests = this.employeeHelperService.loggedInEmployeeRequests;

  ngOnInit(): void {
    this.timeOffCategoryHelperService.initializeCategories();
    this.employeeHelperService.loadLoggedInEmployeeData();
  }

  selectRequest(review_id: string) {
    this.navigationService.goToUrl(`time-off/requests/${review_id}`);
  }

  onPageChange(pageNumber: number) {
    const arg = {
      page_no: pageNumber,
      per_page: this.requests().perPage,
      search: '',
    };
    this.loadingService.setLoadingSpinner(true);
    this.employeeHelperService
      .loadLoggedInEmployeeRequestsFromApi(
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

  searchRequests(search: string) {
    const arg = {
      page_no: 1,
      per_page: 10,
      search: search,
    };
    this.loadingService.setLoadingSpinner(true);
    this.employeeHelperService
      .loadLoggedInEmployeeRequestsFromApi(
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

  openRequestForm(request: TimeOffRequestResponseDTO | null, isNew: boolean) {
    // console.log(request, isNew);
    const today = new Date().toISOString().split('T')[0];
    const writeDto = isNew
      ? {
          employee_id: this.employee()!.id,
          start_date: today,
          end_date: today,
          status: TimeOffRequestStatus.Submitted,
          hours_requested: 0,
          category_id: '',
          notes: '',
          is_active: true,
        }
      : TimeOffRequestMapper.toWriteDTO(request!);
    const requestId: string | null = request !== null ? request!.id : null;
    this.timeOffRequestHelperService.openRequestForm(
      requestId,
      writeDto,
      isNew,
    );
  }
}
