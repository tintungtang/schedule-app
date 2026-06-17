import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { ApiJsonObject, CreateScheduleTaskRequest, TaskType, } from '../../models/schedule-task.model';
import { ScheduleStore } from '../../services/schedule.store';
import { EmailPayloadComponent } from './payload-forms/email-payload';
import { FileImportPayloadComponent } from './payload-forms/file-import-payload';
import { FileReadPayloadComponent } from './payload-forms/file-read-payload';
import { FormFillPayloadComponent } from './payload-forms/form-fill-payload';

type ScheduleCreateForm = FormGroup<{
  taskType: FormControl<TaskType>;
  scheduleAt: FormControl<string>;
  cronExpr: FormControl<string>;
  userInputCronExpr: FormControl<string>;
  maxRetry: FormControl<number>;
  timeoutSeconds: FormControl<number>;
  payload: FormControl<ApiJsonObject>;
}>;

type CronPreset = {
  label: string;
  value: string;
};

const INTEGER_PATTERN = /^\d+$/;
const CRON_FIELD_PATTERN = /^[\d*/,\-?LW#A-Z]+$/i;
const CRON_PRESETS: readonly CronPreset[] = [
  {label: '1 Minute', value: '* * * * *'},
  {label: '5 Minutes', value: '*/5 * * * *'},
  {label: '15 Minutes', value: '*/15 * * * *'},
  {label: '1 Hour', value: '0 * * * *'},
];
const DEFAULT_PAYLOADS: Record<TaskType, ApiJsonObject> = {
  [TaskType.FILE_READ]: {filePath: ''},
  [TaskType.FILE_IMPORT]: {files: []},
  [TaskType.FORM_FILL]: {template: '', data: {}},
  [TaskType.EMAIL]: {to: [], subject: '', body: ''},
};

@Component({
  imports: [
    EmailPayloadComponent,
    FileImportPayloadComponent,
    FileReadPayloadComponent,
    FormFillPayloadComponent,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './schedule-create-page.html',
  styleUrl: './schedule-create-page.scss',
})
export class ScheduleCreatePage {
  private readonly router = inject(Router);
  private readonly schedules = inject(ScheduleStore);

  protected readonly taskTypes = Object.values(TaskType);
  protected readonly cronPresets = CRON_PRESETS;
  protected readonly TaskType = TaskType;
  protected readonly submitting = new FormControl(false, {nonNullable: true});
  protected readonly advancedCronExpr = signal(false);
  protected submitError: string | null = null;

  protected readonly form: ScheduleCreateForm = new FormGroup(
    {
      taskType: new FormControl<TaskType>(TaskType.FILE_READ, {
        nonNullable: true,
        validators: [ Validators.required ],
      }),
      scheduleAt: new FormControl('', {
        nonNullable: true,
        validators: [ futureDateTimeValidator() ],
      }),
      userInputCronExpr: new FormControl('', {
        nonNullable: true,
        validators: [ cronExpressionValidator() ],
      }),
      cronExpr: new FormControl('', {
        nonNullable: true,
        validators: [ cronExpressionValidator() ],
      }),
      maxRetry: new FormControl(3, {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.pattern(INTEGER_PATTERN),
          Validators.min(0),
          Validators.max(20),
        ],
      }),
      timeoutSeconds: new FormControl(300, {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.pattern(INTEGER_PATTERN),
          Validators.min(1),
          Validators.max(86400),
        ],
      }),
      payload: new FormControl(defaultPayloadFor(TaskType.FILE_READ), {
        nonNullable: true,
      }),
    },
    {validators: [ singleScheduleModeValidator() ]},
  );

  constructor() {
    this.form.controls.taskType.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((taskType) => {
        this.form.controls.payload.setValue(defaultPayloadFor(taskType));
        this.form.controls.payload.markAsPristine();
        this.form.controls.payload.markAsUntouched();
      });
  }

  protected setAdvancedCronExpr(advancedCronExpr: boolean) {
    this.advancedCronExpr.set(advancedCronExpr);

    if (
      !advancedCronExpr &&
      this.form.controls.userInputCronExpr.value &&
      !CRON_PRESETS.some(
        (preset) => preset.value === this.form.controls.cronExpr.value,
      )
    ) {
      this.form.controls.userInputCronExpr.setValue('');
    }
  }

  protected setCronExpr(cronExpr: string) {
    this.form.controls.userInputCronExpr.setValue(cronExpr);
    this.form.controls.userInputCronExpr.markAsDirty();
    this.form.updateValueAndValidity();
  }

  protected markCronExprTouched() {
    this.form.controls.cronExpr.markAsTouched();
  }

  protected async submit() {
    this.submitError = null;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.setValue(true);
    try {
      const task = await this.schedules.createTask(this.toRequest());
      void this.router.navigate([ '/schedules', task?.id ?? '' ]);
    } catch {
      this.submitError =
        'Unable to create schedule. Check the form and try again.';
    } finally {
      this.submitting.setValue(false);
    }
  }

  protected errorFor(control: AbstractControl | null, label: string) {
    if (!control || !(control.touched || control.dirty) || !control.errors) {
      return null;
    }

    if (control.hasError('required')) {
      return `${label} is required.`;
    }

    if (control.hasError('min')) {
      return `${label} must be at least ${control.getError('min').min}.`;
    }

    if (control.hasError('max')) {
      return `${label} must be ${control.getError('max').max} or less.`;
    }

    if (control.hasError('pattern')) {
      return `${label} must be a whole number.`;
    }

    if (control.hasError('trimmedLength')) {
      return `${label} cannot be blank.`;
    }

    if (control.hasError('futureDateTime')) {
      return `${label} must be in the future.`;
    }

    if (control.hasError('cronExpression')) {
      return 'Enter a valid 5-field cron expression.';
    }

    if (control.hasError('pathList')) {
      return 'Enter at least one file path, one per line or separated by commas.';
    }

    if (control.hasError('emailList')) {
      return 'Enter at least one valid email address, one per line or separated by commas.';
    }

    if (control.hasError('jsonObject')) {
      return 'Enter a valid JSON object.';
    }

    return `${label} is invalid.`;
  }

  protected scheduleModeError() {
    const scheduleAt = this.form.controls.scheduleAt.value;
    const cronExpr = this.form.controls.cronExpr.value.trim();

    if (
      scheduleAt &&
      cronExpr &&
      (this.form.controls.scheduleAt.touched ||
        this.form.controls.cronExpr.touched)
    ) {
      return 'Use either schedule time or cron expression, not both.';
    }

    return null;
  }

  private toRequest(): CreateScheduleTaskRequest {
    const value = this.form.getRawValue();
    const request: CreateScheduleTaskRequest = {
      type: value.taskType,
      payload: value.payload,
      maxRetry: value.maxRetry,
      timeoutSeconds: value.timeoutSeconds,
    };

    if (value.scheduleAt) {
      request.scheduleAt = new Date(value.scheduleAt).toISOString();
    }

    if (value.userInputCronExpr.trim()) {
      request.cronExpr = value.userInputCronExpr.trim();
    }

    return request;
  }
}

function futureDateTimeValidator(): ValidatorFn {
  return (control: AbstractControl<string>): ValidationErrors | null => {
    if (!control.value) {
      return null;
    }

    return new Date(control.value).getTime() > Date.now()
      ? null
      : {futureDateTime: true};
  };
}

function cronExpressionValidator(): ValidatorFn {
  return (control: AbstractControl<string>): ValidationErrors | null => {
    const value = control.value.trim();

    if (!value) {
      return null;
    }

    const fields = value.split(/\s+/);

    return fields.length === 5 &&
    fields.every((field) => CRON_FIELD_PATTERN.test(field))
      ? null
      : {cronExpression: true};
  };
}

function singleScheduleModeValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const scheduleAt = control.get('scheduleAt')?.value;
    const cronExpr = control.get('cronExpr')?.value;

    return scheduleAt && cronExpr?.trim() ? {singleScheduleMode: true} : null;
  };
}

function defaultPayloadFor(taskType: TaskType): ApiJsonObject {
  return JSON.parse(
    JSON.stringify(DEFAULT_PAYLOADS[taskType]),
  ) as ApiJsonObject;
}
