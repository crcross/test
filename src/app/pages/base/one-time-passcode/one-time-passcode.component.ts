import { NgClass } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import {
  FormGroup,
  FormBuilder,
  Validators,
  ReactiveFormsModule,
} from '@angular/forms';
import { Router } from '@angular/router';
import { AuthHelperService } from 'standards-components';
import { LoadingSpinnerSmallComponent } from 'standards-components';

@Component({
  selector: 'app-one-time-passcode',
  templateUrl: './one-time-passcode.component.html',
  styleUrls: ['./one-time-passcode.component.css'],
  imports: [NgClass, ReactiveFormsModule, LoadingSpinnerSmallComponent],
})
export class OneTimePasscodeComponent implements OnInit {
  otpFormGroup!: FormGroup;
  otpMessage: string = '';
  isError: boolean = false;
  resendDisabled: boolean = false;
  countdown: number = 60;
  _loading = signal<boolean>(false);
  private countdownInterval: any;
  private formBuilder = inject(FormBuilder);
  private router = inject(Router);
  private authHelperService = inject(AuthHelperService);

  ngOnInit(): void {
    this.otpFormGroup = this.formBuilder.group({
      digit1: ['', [Validators.required, Validators.pattern(/^[a-zA-Z0-9]$/)]],
      digit2: ['', [Validators.required, Validators.pattern(/^[a-zA-Z0-9]$/)]],
      digit3: ['', [Validators.required, Validators.pattern(/^[a-zA-Z0-9]$/)]],
      digit4: ['', [Validators.required, Validators.pattern(/^[a-zA-Z0-9]$/)]],
      digit5: ['', [Validators.required, Validators.pattern(/^[a-zA-Z0-9]$/)]],
      digit6: ['', [Validators.required, Validators.pattern(/^[a-zA-Z0-9]$/)]],
    });
  }

  ngOnDestroy(): void {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
    }
  }

  onDigitInput(event: any, nextField: HTMLInputElement | null): void {
    const input = event.target as HTMLInputElement;
    const value = input.value;

    if (!/^[a-zA-Z0-9]$/.test(value)) {
      input.value = '';
      return;
    }

    input.value = value.toUpperCase();

    if (value && nextField) {
      nextField.focus();
    }
  }

  onKeyDown(
    event: KeyboardEvent,
    prevField: HTMLInputElement | null,
    currentField: HTMLInputElement,
  ): void {
    if (event.key === 'Backspace') {
      const currentValue = currentField.value;

      if (!currentValue && prevField) {
        event.preventDefault();
        prevField.focus();
        prevField.value = '';
        const controlName = prevField.getAttribute('formControlName');
        if (controlName) {
          this.otpFormGroup.get(controlName)?.setValue('');
        }
      }
    }

    if (event.ctrlKey && event.key === 'v') {
      event.preventDefault();
      this.handlePaste(event);
    }
  }

  handlePaste(event: any): void {
    const pasteData = event.clipboardData?.getData('text') || '';
    const alphanumericOnly = pasteData
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase();

    if (alphanumericOnly.length === 6) {
      this.otpFormGroup.patchValue({
        digit1: alphanumericOnly[0],
        digit2: alphanumericOnly[1],
        digit3: alphanumericOnly[2],
        digit4: alphanumericOnly[3],
        digit5: alphanumericOnly[4],
        digit6: alphanumericOnly[5],
      });
    }
  }

  verifyOTP(): void {
    if (this.otpFormGroup.invalid) {
      return;
    }

    const otp =
      this.otpFormGroup.get('digit1')?.value +
      this.otpFormGroup.get('digit2')?.value +
      this.otpFormGroup.get('digit3')?.value +
      this.otpFormGroup.get('digit4')?.value +
      this.otpFormGroup.get('digit5')?.value +
      this.otpFormGroup.get('digit6')?.value;
    this._loading.set(true);
    this.authHelperService.authenticateOTP(otp).subscribe({
      next: (response) => {
        this.isError = false;
        this.otpMessage = response.detail ?? 'Verification successful!';
        setTimeout(() => {
          this.router.navigate(['/home']);
        }, 1000);
        this._loading.set(false);
      },
      error: (error) => {
        this.isError = true;
        this.otpMessage =
          error.error?.message ||
          error.error.detail ||
          'Invalid verification code. Please try again.';
        this.clearOTPFields();
        this._loading.set(false);
      },
    });
  }

  resendCode(): void {
    if (this.resendDisabled) {
      return;
    }
    this.router.navigate(['/login']);
  }

  startCountdown(): void {
    this.resendDisabled = true;
    this.countdown = 60;

    this.countdownInterval = setInterval(() => {
      this.countdown--;
      if (this.countdown <= 0) {
        clearInterval(this.countdownInterval);
        this.resendDisabled = false;
      }
    }, 1000);
  }

  clearOTPFields(): void {
    this.otpFormGroup.reset();
    setTimeout(() => {
      const firstField = document.querySelector(
        'input[formControlName="digit1"]',
      ) as HTMLInputElement;
      if (firstField) {
        firstField.focus();
      }
    }, 100);
  }
}
