import {
  Component,
  EventEmitter,
  inject,
  Input,
  OnDestroy,
  OnInit,
  Output,
  signal,
  WritableSignal,
  computed,
} from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, map, Observable, of, Subject, takeUntil } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  animate,
  state,
  style,
  transition,
  trigger,
} from '@angular/animations';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogRef,
} from '@angular/material/dialog';
import { HotFormGroup, HotFormListItem } from '../hot-form/hot-form.component';
import {
  HotNest,
  HotNesterizerComponent,
} from '../hot-nesterizer/hot-nesterizer.component';
import { ProjectTaskService } from '../../../api/Services/ProjectTaskService';
import { ProjectTask } from '../../../api/Models/Modular/ProjectTask';
import { User } from '../../../models/user';
import { UserService } from '../../../services/user-service.service';
import { ProjectTaskGroup } from '../../../api/Models/Modular/ProjectTaskGroup';
import { ProjectTaskGroupService } from '../../../api/Services/ProjectTaskGroupService';
import { ProjectTaskTypeService } from '../../../api/Services/ProjectTaskTypeService';
import { MatModule } from '../../../modules/shared/material.module';
@Component({
  selector: 'app-task',
  templateUrl: './task.component.html',
  styleUrls: ['./task.component.css'],
  imports: [MatModule, HotNesterizerComponent],
})
export class ProjectTaskComponent implements OnInit, OnDestroy {
  dialogRef = inject<MatDialogRef<ProjectTaskComponent>>(MatDialogRef, {
    optional: true,
  })!;
  data = inject<ProjectTask>(MAT_DIALOG_DATA, { optional: true })!;

  private _snackBar = inject(MatSnackBar);
  private unsubscribe = new Subject<void>();
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  readonly dialog = inject(MatDialog);
  private taskService = inject(ProjectTaskService);
  private taskTypeService = inject(ProjectTaskTypeService);
  private userService = inject(UserService);
  private projectService = inject(ProjectTaskGroupService);
  // State with signals
  hotNest!: HotNest;
  @Input() nestCount = 0;
  @Input() tableView = true;
  isNew = signal(false);
  list = signal<Observable<ProjectTask[]>>(of([]));

  private _task!: ProjectTask;
  @Input()
  set task(value: ProjectTask) {
    if (value) {
      this._task = value;
      this.tableView = false;
      if (!value.id) {
        this.isNew.set(true);
      }
      this.taskChange.emit(value);
    }
    this.hotNest = this.getNest();
    this.hotNest.form?.formGroup.patchValue(value, { emitEvent: false });
  }

  get task(): ProjectTask {
    return this._task;
  }
  @Output() taskChange = new EventEmitter<ProjectTask>();

  private _user!: User;
  @Input()
  get user(): User {
    return this._user;
  }
  set user(value: User) {
    if (value) {
      this._user = value;
    }
  }

  private _project!: ProjectTaskGroup;
  @Input()
  get project(): ProjectTaskGroup {
    return this._project;
  }
  set project(value: ProjectTaskGroup) {
    if (value) {
      this._project = value;
    }
  }

  ngOnInit(): void {
    this.loadRouting();

    if (this.data) {
      this.task = this.data;
    }

    this.task = this.task;

    this.list = signal(this.loadProjectTasks());
  }

  getNest(): HotNest {
    return {
      form: {
        formGroup: new FormGroup({
          id: new FormControl(0), // usually hidden or readonly
          alias: new FormControl(''),
          projectTaskTypeId: new FormControl(0),
          linkToWorkItem: new FormControl(''),
          dueDate: new FormControl(new Date()),
          startDate: new FormControl(new Date()),
          isDeleted: new FormControl(false),
          isComplete: new FormControl(false),
          assignedToUserId: new FormControl(null),
          assignedToRoleId: new FormControl(null),
          projectId: new FormControl(this.project?.id),
          dependsOnTaskId: new FormControl(null),
        }),
        cols: 3,
        id: 'id', // primary key
        formGroupOptions: [
          new HotFormListItem(
            'alias',
            undefined,
            undefined,
            undefined,
            12,
            1,
          ).text('Alias'),
          new HotFormListItem(
            'projectTaskTypeId',
            undefined,
            undefined,
            undefined,
            12,
            2,
          ).select('Task Type', 'id', 'name', this.getProjectTaskTypes()),
          new HotFormListItem(
            'linkToWorkItem',
            undefined,
            undefined,
            undefined,
            12,
            1,
          ).text(
            'Link To Work Item',
            this.isNew(),
            undefined,
            !this.task?.linkToWorkItem
              ? []
              : [
                  {
                    label: 'Go To',
                    icon: 'open_in_new',
                    description: 'Go To Work Item',
                    color: 'primary',
                    functionSubscription: (value: string) => {
                      this.router.navigateByUrl(value);
                    },
                  },
                ],
          ),
          new HotFormListItem(
            'dueDate',
            undefined,
            undefined,
            undefined,
            6,
            1,
          ).date('Due Date'),
          new HotFormListItem(
            'startDate',
            undefined,
            undefined,
            undefined,
            6,
            1,
          ).date('Start Date'),

          new HotFormListItem(
            'assignedToUserId',
            undefined,
            undefined,
            undefined,
            6,
            1,
          ).select('Assigned To User', 'id', 'name', this.getUsers()),
          new HotFormListItem(
            'assignedToRoleId',
            undefined,
            undefined,
            undefined,
            6,
            1,
          ).select('Assigned To Role', 'id', 'name', this.getRoles()),
          ...(this.project
            ? []
            : [
                new HotFormListItem(
                  'projectId',
                  undefined,
                  undefined,
                  undefined,
                  6,
                  1,
                ).select('Project', 'id', 'name', this.getProjects()),
              ]),
          new HotFormListItem(
            'dependsOnTaskId',
            undefined,
            undefined,
            undefined,
            6,
            1,
          ).select('Depends On Task', 'id', 'alias', this.getTasks()),
          new HotFormListItem(
            'isComplete',
            undefined,
            undefined,
            undefined,
            6,
            1,
          ).checkbox('Is Complete'),
        ],
      },
      routerLink: (task: ProjectTask) => {
        this.router.navigateByUrl(`/editTask/${task.id}`);
      },
      name: 'ProjectTasks',
      titleKey: 'task',

      componentInputPropertyName: 'task',
      componentOutputPropertyName: 'task',
      dialogRef: signal(this.dialogRef),
      tabComponents: signal(this.createTabs()),
      component: signal(ProjectTaskComponent),
      saveSubscription: (task: ProjectTask) => {
        this.taskService
          .putProjectTask(task.id, task)
          .pipe(takeUntil(this.unsubscribe))
          .subscribe({
            next: (response) => {
              const message = response
                ? 'Successfully Saved ProjectTask'
                : 'Failed Updating ProjectTask';
              const panelClass = response ? 'mat-success' : 'mat-warn';

              this._snackBar.open(message, 'Close', {
                duration: 3000,
                panelClass: ['mat-toolbar', panelClass],
              });

              if (response) {
                this.hotNest.form?.formGroup.patchValue(response, {
                  emitEvent: false,
                });
                this.taskChange.emit(response);
              }
            },
            error: () => this.showError('Failed Updating Task'),
          });
      },
      deleteSubscription: (task: ProjectTask) => {
        this.taskService
          .deleteProjectTask(task.id)
          .pipe(takeUntil(this.unsubscribe))
          .subscribe({
            next: (response) => {
              const message = response
                ? 'Successfully Deleted ProjectTask'
                : 'Failed Deleting ProjectTask';
              this.showMessage(message, response ? 'success' : 'warn');
            },
            error: () => this.showError('Failed Deleting ProjectTask'),
          });
      },
      addSubscription: (task: ProjectTask) => {
        this.taskService
          .postProjectTask(task)
          .pipe(takeUntil(this.unsubscribe))
          .subscribe({
            next: (response) => {
              if (response) {
                this.router.navigateByUrl(`/editTask/${response.id}`);
                this.isNew.set(false);
                this.showMessage(
                  'Successfully Created New ProjectTask',
                  'success',
                );
              } else {
                this.showMessage('Failed Creating ProjectTask', 'warn');
              }
            },
            error: () => this.showError('Failed Creating ProjectTask'),
          });
      },
      modalSubscription: () => {
        const dialogRef = this.dialog.open(ProjectTaskComponent, {
          hasBackdrop: true,
          autoFocus: false,
          height: '40%',
          width: '60%',
          disableClose: false,
          data: { nest: this.hotNest, value: { id: 0 } },
        });

        dialogRef
          .afterClosed()
          .pipe(takeUntil(this.unsubscribe))
          .subscribe((result) => {
            if (result && this.hotNest.addSubscription) {
              this.hotNest.addSubscription(result);
            }
          });
      },
    };
  }

  private showMessage(message: string, type: 'success' | 'warn'): void {
    this._snackBar.open(message, 'Close', {
      duration: 3000,
      panelClass: ['mat-toolbar', `mat-${type}`],
    });
  }

  private showError(message: string): void {
    this.showMessage(message, 'warn');
  }

  loadRouting(): void {
    this.route.paramMap
      .pipe(takeUntil(this.unsubscribe))
      .subscribe((params) => {
        if (JSON.stringify(params) !== '{}') {
          if (params.get('taskId') == null) {
            return;
          }
          if (+(params.get('taskId') || 0) <= 0) {
            this.isNew.set(true);
            return;
          }

          this.taskService
            .getProjectTask(+(params.get('taskId') || 0))
            .pipe(takeUntil(this.unsubscribe))
            .subscribe({
              next: (response) => {
                if (response) {
                  this.task = response;
                } else {
                  this.showError('Failed Getting Task Info');
                }
              },
              error: () => this.showError('Failed Getting Task Info'),
            });
        }
      });
  }

  createTabs(): HotNest[] {
    return [];
  }

  ngOnDestroy(): void {
    this.unsubscribe.next();
    this.unsubscribe.complete();
  }
  getProjectTaskTypes(): Observable<{ name: string; id: number }[]> {
    return this.taskTypeService.getProjectTaskTypes().pipe(
      takeUntil(this.unsubscribe),
      map((response) => {
        if (response) {
          return response.results.map((x: { name: any; id: any }) => ({
            name: x.name,
            id: x.id,
          }));
        } else {
          //this.showError('Error fetching Practiceses');
          return [];
        }
      }),
      catchError((error) => {
        //this.showError('Error fetching Practiceses');
        throw error;
      }),
    );
  }
  getUsers(): Observable<{ name: string; id: number }[]> {
    return this.userService.getUsers(undefined, this.isNew()).pipe(
      takeUntil(this.unsubscribe),
      map((response) => {
        if (response) {
          return response.results.map((x: User) => ({
            name: x.fullName,
            id: x.id,
          }));
        } else {
          //this.showError('Error fetching Practiceses');
          return [];
        }
      }),
      catchError((error) => {
        //this.showError('Error fetching Practiceses');
        throw error;
      }),
    );
  }

  getRoles(): Observable<{ name: string; id: number }[]> {
    return this.userService.getRoles().pipe(
      takeUntil(this.unsubscribe),
      map((response) => {
        if (response.success) {
          return response.data.map((x) => ({ name: x.name, id: x.id }));
        } else {
          //this.showError('Error fetching Practiceses');
          return [];
        }
      }),
      catchError((error) => {
        //this.showError('Error fetching Practiceses');
        throw error;
      }),
    );
  }
  getAllTasks(): Observable<any> {
    return this.taskService.getProjectTasks(this.isNew()).pipe(
      takeUntil(this.unsubscribe),
      map((response) => {
        if (response) {
          return response;
        } else {
          this.showError('Failed Getting All Tasks');
          return [];
        }
      }),
      catchError((error) => {
        this.showError('Failed Loading All Tasks');
        throw error;
      }),
    );
  }
  getTasks() {
    if (this.project || this.task) {
      return this.taskService
        .getProjectTaskByProjectId(this.project?.id || this.task.projectId)
        .pipe(
          takeUntil(this.unsubscribe),
          map((response) => {
            if (response) {
              return response;
            } else {
              this.showError('Failed Getting Project Tasks');
              return [];
            }
          }),
          catchError((error) => {
            this.showError('Failed Loading Project Tasks');
            throw error;
          }),
        );
    }
    return of([]);
  }

  getProjects(): Observable<ProjectTaskGroup[]> {
    return this.projectService
      .getProjectTaskGroups(this.isNew() || !this.tableView)
      .pipe(
        takeUntil(this.unsubscribe),
        map((response) => {
          if (response) {
            return response.results;
          } else {
            this.showError('Failed Getting Project Tasks');
            return [];
          }
        }),
        catchError((error) => {
          this.showError('Failed Loading Project Tasks');
          throw error;
        }),
      );
  }

  getProjectTasks(): Observable<any> {
    return this.taskService
      .getProjectTaskByProjectId(this.project?.id || this.task?.projectId)
      .pipe(
        takeUntil(this.unsubscribe),
        map((response) => {
          if (response) {
            return response;
          } else {
            this.showError('Failed Getting Project Tasks');
            return [];
          }
        }),
        catchError((error) => {
          this.showError('Failed Loading Project Tasks');
          throw error;
        }),
      );
  }

  getUserTasks(): Observable<any> {
    return this.taskService.getProjectTaskByUserId(this.user.id).pipe(
      takeUntil(this.unsubscribe),
      map((response) => {
        if (response) {
          return response;
        } else {
          this.showError('Failed Getting User Tasks');
          return [];
        }
      }),
      catchError((error) => {
        this.showError('Failed Loading User Tasks');
        throw error;
      }),
    );
  }
  loadProjectTasks(): Observable<any> {
    if (this.isNew() || this.task) {
      return of([]);
    }
    if (this.user) {
      return this.getUserTasks();
    }

    if (this.project) {
      return this.getProjectTasks();
    }
    return this.getAllTasks();
  }
}
