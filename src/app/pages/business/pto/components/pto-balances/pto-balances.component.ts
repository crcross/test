import { Component, inject, OnInit } from '@angular/core';
import { TimeOffBalanceHelperService } from '../../../../../services/business/time_off/time-off-balance-helper.service';
import { DecimalPipe } from '@angular/common';
import { TimeOffRequestMapper } from '../../../../../models/mapping/time_off/time-off-request.mapper';
import {
  TimeOffRequestResponseDTO,
  TimeOffRequestStatus,
} from '../../../../../api';

import { TimeOffRequestHelperService } from '../../../../../services/business/time_off/time-off-request-helper.service';
import { UserHelperService } from 'standards-components';
import { TimeOffCategoryHelperService } from '../../../../../services/business/time_off/time-off-category-helper.service';
import { EmployeeHelperService } from '../../../../../services/base/people/employee-helper.service';
import { take } from 'rxjs';
import { SnackbarHelperService } from 'standards-components';
import { PaginatorComponent } from 'standards-components';

@Component({
  selector: 'app-pto-balances',
  templateUrl: './pto-balances.component.html',
  styleUrls: ['./pto-balances.component.css'],
  imports: [DecimalPipe],
})
export class PtoBalancesComponent implements OnInit {
  private userHelperService = inject(UserHelperService);
  private employeeHelperService = inject(EmployeeHelperService);
  private timeOffRequestCategoryService = inject(TimeOffCategoryHelperService);
  private timeOffRequestHelperService = inject(TimeOffRequestHelperService);
  private snackbarService = inject(SnackbarHelperService);

  employee = this.userHelperService.loggedInEmployee;
  balances = this.employeeHelperService.loggedInEmployeeBalances;

  ngOnInit() {
    this.timeOffRequestCategoryService.initializeCategories();
    this.employeeHelperService.loadLoggedInEmployeeData();
  }

  openRequestForm(request: TimeOffRequestResponseDTO | null, isNew: boolean) {
    const today = new Date().toISOString().split('T')[0];
    const employee = this.employee();
    if (!employee) return;
    const writeDto = isNew
      ? {
          employee_id: employee.id,
          start_date: today,
          end_date: today,
          status: TimeOffRequestStatus.Submitted,
          hours_requested: 0,
          category_id: '',
          notes: '',
          is_active: true,
        }
      : TimeOffRequestMapper.toWriteDTO(request!);
    this.timeOffRequestHelperService
      .openRequestForm(request?.id ?? null, writeDto, isNew)
      .add(() => {
        this.employeeHelperService.loadLoggedInEmployeeData();
      });
  }
}
