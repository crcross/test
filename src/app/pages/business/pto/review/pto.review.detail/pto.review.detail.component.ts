import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { TimeOffRequestHelperService } from '../../../../../services/business/time_off/time-off-request-helper.service';
import { DatePipe, NgClass } from '@angular/common';
import {
  FormGroup,
  FormBuilder,
  Validators,
  ReactiveFormsModule,
  FormsModule,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  TimeOffRequestResponseDTO,
  BasicTimeOffCategoryResponseDTO,
  TimeOffRequestStatus,
  TimeOffRequestsService,
  TimeOffRequestWriteDTO,
} from '../../../../../api';
import { TimeOffCategoryHelperService } from '../../../../../services/business/time_off/time-off-category-helper.service';
import { EmployeeHelperService } from '../../../../../services/base/people/employee-helper.service';
import { SnackbarHelperService } from 'standards-components';
import { LoadingService } from 'standards-components';

@Component({
  selector: 'app-pto-review-detail',
  templateUrl: './pto.review.detail.component.html',
  styleUrls: ['./pto.review.detail.component.css'],
  imports: [NgClass, DatePipe, ReactiveFormsModule, FormsModule],
})
export class PtoReviewDetailComponent implements OnInit {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private requestService = inject(TimeOffRequestsService);
  private requestHelperService = inject(TimeOffRequestHelperService);
  private categoryHelperService = inject(TimeOffCategoryHelperService);
  private employeeHelperService = inject(EmployeeHelperService);
  private snackBar = inject(SnackbarHelperService);
  private loadingService = inject(LoadingService);

  request = signal<TimeOffRequestResponseDTO>({} as TimeOffRequestResponseDTO);
  employeeName = signal<string>('');
  isEditMode = signal(false);
  isEditingNotes = signal(false);
  notesText: string = '';
  form!: FormGroup;
  requestId!: string;
  categories = this.categoryHelperService.timeOffCategories;

  _confirmApproval: boolean = false;
  _confirmDenial: boolean = false;
  _denialReason: string = '';
  _loading: boolean = false;

  ngOnInit(): void {
    this.requestId = this.route.snapshot.paramMap.get('id') || '';
    this.categoryHelperService.initializeCategories();
    this.loadRequest();
    this.buildForm();
  }

  loadRequest(refresh: boolean = false): void {
    this.requestHelperService
      .loadSelectedRequest(refresh, this.requestId)
      .subscribe({
        next: (data) => {
          this.request.set(data);
          this.notesText = data.supervisor_notes || '';
          this.loadEmployeeName(data.employee_id);
          if (this.form) {
            this.patchFormValues();
          }
        },
        error: (error) => {
          console.error('Error loading request:', error);
          // Handle error (show toast, redirect, etc.)
          this.snackBar.open('Error loading request', 'error');
          this.navigateBack();
        },
      });
  }

  loadEmployeeName(employeeId: string): void {
    this.employeeHelperService
      .loadSelectedEmployeeFromApi(employeeId)
      .subscribe({
        next: (employee) => {
          // Adjust based on your employee model structure
          this.employeeName.set(
            `${employee.person_record.first_name} ${employee.person_record.last_name}`,
          );
        },
        error: (error) => {
          console.error('Error loading employee:', error);
          this.employeeName.set('Unknown Employee');
        },
      });
  }

  buildForm(): void {
    this.form = this.fb.group({
      start_date: ['', Validators.required],
      end_date: ['', Validators.required],
      category_id: ['', Validators.required],
      hours_requested: [0, [Validators.required, Validators.min(1)]],
      supervisor_notes: [''],
    });

    if (this.request()) {
      this.patchFormValues();
    }
  }

  patchFormValues(): void {
    const req = this.request();
    this.form.patchValue({
      start_date: this.formatDateForInput(req.start_date),
      end_date: this.formatDateForInput(req.end_date),
      category_id: req.category_id,
      hours_requested: req.hours_requested,
      supervisor_notes: req.supervisor_notes || '',
    });
  }

  formatDateForInput(dateString: string): string {
    if (!dateString) return '';
    return dateString.split('T')[0];
  }

  toggleEditMode(): void {
    const currentMode = this.isEditMode();
    this.isEditMode.set(!currentMode);

    if (!currentMode) {
      // Entering edit mode - patch current values
      this.patchFormValues();
    } else {
      // Exiting edit mode - reset form
      this.form.reset();
      this.patchFormValues();
    }
  }

  onSave(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this._loading = true;

    const formValue = this.form.getRawValue();
    const updatePayload = {
      ...this.request(),
      ...formValue,
    };

    this.requestService
      .updateApiV1TimeOffRequestsIdPut(this.requestId, updatePayload)
      .subscribe({
        next: (updatedRequest) => {
          this.request.set(updatedRequest.data);
          this.notesText = updatedRequest.data.supervisor_notes || '';
          this._loading = false;
          this.isEditMode.set(false);
          this.snackBar.open('Request updated successfully', 'success');
        },
        error: (error) => {
          this._loading = false;
          console.error('Error updating request:', error);
          this.snackBar.open(error.err.detail, 'error');
        },
      });
  }

  approveRequest(): void {
    this.updateRequestStatus('approved');
    this._confirmApproval = false;
  }

  denyRequest(): void {
    // Update supervisor notes with denial reason if provided
    if (!this._denialReason || this._denialReason === '') return;

    const updatedNotes = this.request().supervisor_notes
      ? `${this.request().supervisor_notes}\n\nDenial Reason: ${this._denialReason}`
      : `Denial Reason: ${this._denialReason}`;

    this.updateRequestStatus('denied', updatedNotes);
    this._confirmDenial = false;
  }

  updateRequestStatus(status: TimeOffRequestStatus, notes?: string): void {
    this.loadingService.setLoadingSpinner(true);
    const currentRequest = this.request();

    const updatePayload: TimeOffRequestWriteDTO = {
      employee_id: currentRequest.employee_id,
      start_date: currentRequest.start_date,
      end_date: currentRequest.end_date,
      status: status,
      hours_requested: currentRequest.hours_requested,
      category_id: currentRequest.category_id,
      notes: currentRequest.notes,
      supervisor_notes: this.notesText,
    };

    if (notes !== undefined) {
      updatePayload.supervisor_notes = notes;
    }

    this.requestService
      .updateApiV1TimeOffRequestsIdPut(this.requestId, updatePayload)
      .subscribe({
        next: (updatedRequest) => {
          this.request.set(updatedRequest.data);
          this.notesText = updatedRequest.data.supervisor_notes || '';
          this.loadingService.setLoadingSpinner(false);
          console.log(`Request ${status.toLowerCase()} successfully`);
          this.snackBar.open(
            `Request ${status.toLowerCase()} successfully`,
            'success',
          );
        },
        error: (error) => {
          this.loadingService.setLoadingSpinner(false);
          console.error(`Error ${status.toLowerCase()} request:`, error);
          this.snackBar.open(
            `Error ${status.toLowerCase()} request:` + error.err.detail,
            'error',
          );
        },
      });
  }

  saveNotes(): void {
    this._loading = true;
    const currentRequest = this.request();

    const updatePayload: TimeOffRequestWriteDTO = {
      employee_id: currentRequest.employee_id,
      start_date: currentRequest.start_date,
      end_date: currentRequest.end_date,
      status: currentRequest.status,
      hours_requested: currentRequest.hours_requested,
      category_id: currentRequest.category_id,
      notes: currentRequest.notes,
      supervisor_notes: this.notesText,
    };

    this.requestService
      .updateApiV1TimeOffRequestsIdPut(this.requestId, updatePayload)
      .subscribe({
        next: (updatedRequest) => {
          this.request.set(updatedRequest.data);
          this.isEditingNotes.set(false);
          // Show success toast
          this._loading = false;
          console.log('Notes saved successfully');
          this.snackBar.open('Notes saved successfully', 'success');
        },
        error: (error) => {
          this._loading = false;
          console.error('Error saving notes:', error);
          this.snackBar.open('Error saving notes:' + error.err.detail, 'error');
        },
      });
  }

  cancelEditingNotes(): void {
    this.notesText = this.request().supervisor_notes || '';
    this.isEditingNotes.set(false);
  }

  navigateBack(): void {
    this.router.navigate(['/time-off/reviews']);
  }
}
