import {
  Component,
  EventEmitter,
  inject,
  Input,
  OnDestroy,
  OnInit,
  Output,
  signal,
} from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, map, Observable, of, Subject, takeUntil } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogRef,
} from '@angular/material/dialog';
import { HotFormListItem } from '../hot-form/hot-form.component';
import {
  HotNest,
  HotNesterizerComponent,
} from '../hot-nesterizer/hot-nesterizer.component';
import { ProjectTask } from '../../../api/Models/Modular/ProjectTask';
import { ProjectTaskTypeService } from '../../../api/Services/ProjectTaskTypeService';
import { ProjectTaskType } from '../../../api/Models/Modular/ProjectTaskType';
@Component({
  selector: 'app-task',
  templateUrl: './task-type.component.html',
  styleUrls: ['./task-type.component.css'],
  imports: [HotNesterizerComponent],
})
export class ProjectTaskTypeComponent implements OnInit, OnDestroy {
  dialogRef = inject<MatDialogRef<ProjectTaskTypeComponent>>(MatDialogRef, {
    optional: true,
  })!;
  data = inject<ProjectTaskType>(MAT_DIALOG_DATA, { optional: true })!;

  private _snackBar = inject(MatSnackBar);
  private unsubscribe = new Subject<void>();
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  readonly dialog = inject(MatDialog);
  private taskTypeService = inject(ProjectTaskTypeService);
  // State with signals
  hotNest!: HotNest;
  @Input() nestCount = 0;
  @Input() tableView = true;
  isNew = signal(false);
  list = signal<Observable<ProjectTaskType[]>>(of([]));

  private _taskType!: ProjectTaskType;
  @Input()
  set taskType(value: ProjectTaskType) {
    if (value) {
      this._taskType = value;
      this.tableView = false;
      if (!value.id) {
        this.isNew.set(true);
      }
      this.taskTypeChange.emit(value);
    }
    this.hotNest = this.getNest();
    this.hotNest.form?.formGroup.patchValue(value, { emitEvent: false });
  }

  get taskType(): ProjectTaskType {
    return this._taskType;
  }
  @Output() taskTypeChange = new EventEmitter<ProjectTaskType>();

  ngOnInit(): void {
    this.loadRouting();

    if (this.data) {
      this.taskType = this.data;
    }

    this.taskType = this.taskType;
  }

  getNest(): HotNest {
    return {
      form: {
        formGroup: new FormGroup({
          id: new FormControl(0), // usually hidden or readonly
          name: new FormControl(''),
        }),
        cols: 3,
        id: 'id', // primary key
        formGroupOptions: [
          new HotFormListItem(
            'name',
            undefined,
            undefined,
            undefined,
            12,
            1,
          ).text('Name'),
        ],
      },
      routerLink: (task: ProjectTask) => {
        this.router.navigateByUrl(`/editTaskType/${task.id}`);
      },
      name: 'ProjectTasks',
      titleKey: 'task',
      componentInputPropertyName: 'taskType',
      componentOutputPropertyName: 'taskType',
      dialogRef: signal(this.dialogRef),
      tabComponents: signal(this.createTabs()),
      component: signal(ProjectTaskTypeComponent),
      saveSubscription: (task: ProjectTaskType) => {
        this.taskTypeService
          .putProjectTaskType(task.id, task)
          .pipe(takeUntil(this.unsubscribe))
          .subscribe({
            next: (response) => {
              const message = response
                ? 'Successfully Saved Task Type'
                : 'Failed Updating Task Type';
              const panelClass = response ? 'mat-success' : 'mat-warn';

              this._snackBar.open(message, 'Close', {
                duration: 3000,
                panelClass: ['mat-toolbar', panelClass],
              });

              if (response) {
                this.hotNest.form?.formGroup.patchValue(response, {
                  emitEvent: false,
                });
                this.taskTypeChange.emit(response);
              }
            },
            error: () => this.showError('Failed Updating Task Type'),
          });
      },
      deleteSubscription: (task: ProjectTaskType) => {
        this.taskTypeService
          .deleteProjectTaskType(task.id)
          .pipe(takeUntil(this.unsubscribe))
          .subscribe({
            next: (response) => {
              const message = response
                ? 'Successfully Deleted Task Type'
                : 'Failed Deleting Task Type';
              this.showMessage(message, response ? 'success' : 'warn');
            },
            error: () => this.showError('Failed Deleting Task Type'),
          });
      },
      addSubscription: (task: ProjectTask) => {
        this.taskTypeService
          .postProjectTaskType(task)
          .pipe(takeUntil(this.unsubscribe))
          .subscribe({
            next: (response) => {
              if (response) {
                this.list = signal(this.loadProjectTaskTypes());
                this.isNew.set(false);
                this.showMessage(
                  'Successfully Created New Task Type',
                  'success',
                );
              } else {
                this.showMessage('Failed Creating Task Type', 'warn');
              }
            },
            error: () => this.showError('Failed Creating Task Type'),
          });
      },
      modalSubscription: () => {
        const dialogRef = this.dialog.open(ProjectTaskTypeComponent, {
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
          if (params.get('taskTypeId') == null) {
            this.list = signal(this.loadProjectTaskTypes());
            return;
          }
          if (+(params.get('taskTypeId') || 0) <= 0) {
            this.isNew.set(true);

            return;
          }

          this.taskTypeService
            .getProjectTaskType(+(params.get('taskTypeId') || 0))
            .pipe(takeUntil(this.unsubscribe))
            .subscribe({
              next: (response) => {
                if (response) {
                  this.taskType = response;
                } else {
                  this.showError('Failed Getting Task Type Info');
                }
              },
              error: () => this.showError('Failed Getting Task Type Info'),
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

  getTaskTypes(): Observable<ProjectTaskType[]> {
    return this.taskTypeService.getProjectTaskTypes(this.isNew()).pipe(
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

  loadProjectTaskTypes(): Observable<ProjectTaskType[]> {
    if (this.isNew() || this.taskType) {
      return of([]);
    }

    return this.getTaskTypes();
  }
}
