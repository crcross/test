import { Component, inject, OnInit, signal } from '@angular/core';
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
  TimeOffRequestsService,
  TimeOffRequestWriteDTO,
} from '../../../../../api';
import { TimeOffRequestHelperService } from '../../../../../services/business/time_off/time-off-request-helper.service';
import { TimeOffCategoryHelperService } from '../../../../../services/business/time_off/time-off-category-helper.service';
import { take } from 'rxjs';
import { DatePipe, NgClass } from '@angular/common';
import { HasScopeDirective } from 'standards-components';
import { SnackbarHelperService } from 'standards-components';
import { LoadingService } from 'standards-components';

@Component({
  selector: 'app-pto.requests.detail',
  templateUrl: './pto.requests.detail.component.html',
  styleUrls: ['./pto.requests.detail.component.css'],
  imports: [
    NgClass,
    DatePipe,
    ReactiveFormsModule,
    HasScopeDirective,
    FormsModule,
  ],
})
export class PtoRequestsDetailComponent implements OnInit {
  request = signal<TimeOffRequestResponseDTO>({} as TimeOffRequestResponseDTO);
  isEditMode = signal(false);
  form!: FormGroup;
  requestId!: string;
  isEditingNotes = signal(false);
  notesText: string = '';
  _loading: boolean = false;

  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  private requestService = inject(TimeOffRequestsService);
  private requestHelperService = inject(TimeOffRequestHelperService);
  private categoryHelperService = inject(TimeOffCategoryHelperService);
  private snackBar = inject(SnackbarHelperService);
  private loadingService = inject(LoadingService);

  categories = this.categoryHelperService.timeOffCategories;

  ngOnInit(): void {
    this.requestId = this.route.snapshot.paramMap.get('id') || '';
    this.loadRequest();
    this.categoryHelperService.initializeCategories();
    this.buildForm();
  }

  loadRequest(refresh: boolean = false): void {
    this.requestHelperService
      .loadSelectedRequest(refresh, this.requestId)
      .pipe(take(1))
      .subscribe({
        next: (data) => {
          this.request.set(data);
          if (this.form) {
            this.patchFormValues();
          }
        },
        error: (error) => {
          console.error('Error loading request:', error);
          // Handle error (show toast, redirect, etc.)
        },
      });
  }

  buildForm(): void {
    this.form = this.fb.group({
      start_date: ['', Validators.required],
      end_date: ['', Validators.required],
      category_id: ['', Validators.required],
      hours_requested: [0, [Validators.required, Validators.min(1)]],
      notes: [''],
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
      notes: req.notes || '',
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
    this.loadingService.setLoadingSpinner(true);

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
          this.loadingService.setLoadingSpinner(false);
          this.isEditMode.set(false);
          console.log('Request updated successfully');
          this.snackBar.open('Request updated successfully', 'success');
        },
        error: (error) => {
          this.loadingService.setLoadingSpinner(false);
          console.error('Error updating request:', error);
          this.snackBar.open(
            'Error updating request:' + error.err.detail,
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
      notes: this.notesText,
    };

    this.requestService
      .updateApiV1TimeOffRequestsIdPut(this.requestId, updatePayload)
      .subscribe({
        next: (updatedRequest) => {
          this.request.set(updatedRequest.data);
          this._loading = false;
          this.isEditingNotes.set(false);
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
    this.notesText = this.request().notes || '';
    this.isEditingNotes.set(false);
  }

  navigateBack(): void {
    this.router.navigate(['/time-off/requests']);
  }
}
