import { Component, inject, OnInit } from '@angular/core';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import {
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  FormsModule,
  Validators,
} from '@angular/forms';
import { NgClass, NgIf } from '@angular/common';
import { AuthHelperService, LogoComponent } from 'standards-components';
import { NavItemService } from 'standards-components';

@Component({
  selector: 'app-login-page',
  templateUrl: './login-page.component.html',
  styleUrls: ['./login-page.component.scss'],
  imports: [FormsModule, ReactiveFormsModule, LogoComponent],
})
export class LoginPageComponent implements OnInit {
  pageToggle: boolean = false;
  registerFormGroup: FormGroup;
  loginFormGroup: FormGroup;
  loginMessage: string = '';
  isError: boolean = false;

  isServer: boolean = false;

  private navService = inject(NavItemService);
  private authHelperService = inject(AuthHelperService);

  constructor(private fb: FormBuilder) {
    this.registerFormGroup = this.fb.group({
      username: [
        '',
        [
          Validators.required,
          Validators.minLength(3),
          Validators.maxLength(50),
        ],
      ],
      email: [
        '',
        [Validators.required, Validators.email, Validators.maxLength(50)],
      ],
      firstName: [
        '',
        [
          Validators.required,
          Validators.minLength(2),
          Validators.maxLength(50),
        ],
      ],
      lastName: [
        '',
        [
          Validators.required,
          Validators.minLength(2),
          Validators.maxLength(50),
        ],
      ],
      phoneNumber: ['', Validators.pattern('^\\d{10}$')],
    });
    this.loginFormGroup = this.fb.group({
      username: ['', Validators.required],
      password: ['', [Validators.required, Validators.minLength(4)]],
    });
  }

  ngOnInit() {
    this.pageToggle = true;
    this.navService.setNavToggle(false);
  }

  loginUser() {
    if (this.loginFormGroup.valid) {
      const { username, password } = this.loginFormGroup.value;
      this.authHelperService.login(username, password);
    }
  }

  registerUser() {
    if (this.registerFormGroup.valid) {
      this.pageToggle = true;
    }
  }

  togglePage(bool: boolean) {
    this.pageToggle = bool;
  }

  // loginWithMicrosoft() {
  //   this.authHelperService.microsoftLoginNew();
  // }
}
