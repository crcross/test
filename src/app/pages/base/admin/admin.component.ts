import { Component, inject, OnInit } from '@angular/core';
import { SystemCheckService } from 'standards-components';
import { NgIf } from '@angular/common';
import { UserHelperService } from 'standards-components';
import { FormsModule } from '@angular/forms';
import { NavItemService } from 'standards-components';
import { Router, RouterOutlet } from '@angular/router';
// import { EmployeeHelperService } from '../../../services/base/people/employee-helper.service';
import { take } from 'rxjs';

@Component({
  selector: 'app-admin',
  templateUrl: './admin.component.html',
  imports: [NgIf, FormsModule, RouterOutlet],
})
export class AdminComponent implements OnInit {
  private systemCheckService = inject(SystemCheckService);
  private userHelperService = inject(UserHelperService);
  // private employeeHelperService = inject(EmployeeHelperService);
  private navService = inject(NavItemService);
  private router = inject(Router);

  healthStatus: string = 'Checking...';

  users = this.userHelperService.users;
  roles = this.userHelperService.roles;
  scopes = this.userHelperService.scopes;

  editUsersField: string | null = null;
  selectedUser = this.userHelperService.selectedUser;

  ngOnInit(): void {
    this.checkHealth();
  }

  checkHealth() {
    this.systemCheckService.getHealthCheck();
    this.systemCheckService.healthCheck$.subscribe({
      next: (status) => {
        this.healthStatus = status;
        if (this.userHelperService.users().items.length === 0) {
          this.userHelperService.loadUsers().pipe(take(1)).subscribe();
        }
        // if (this.employeeHelperService.allEmployees().items.length === 0) {
        //   this.employeeHelperService.loadAllEmployeesFromApi().pipe(take(1)).subscribe();
        // }
      },
    });
  }

  navigateUrl(route: string) {
    this.router.navigate([route]);
  }
}
