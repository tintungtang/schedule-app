import { Component, inject } from '@angular/core';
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
import { finalize } from 'rxjs';

import {
  ApiJsonObject,
  CreateScheduleTaskRequest,
  TaskType,
} from '../../models/schedule-task.model';
import { ScheduleService } from '../../services/schedule.service';

type FileReadPayloadForm = FormGroup<{
  filePath: FormControl<string>;
}>;

type FileImportPayloadForm = FormGroup<{
  filesText: FormControl<string>;
}>;

type FormFillPayloadForm = FormGroup<{
  template: FormControl<string>;
  dataJson: FormControl<string>;
}>;

type EmailPayloadForm = FormGroup<{
  toText: FormControl<string>;
  subject: FormControl<string>;
  body: FormControl<string>;
}>;

type ScheduleCreateForm = FormGroup<{
  taskType: FormControl<TaskType>;
  scheduleAt: FormControl<string>;
  cronExpr: FormControl<string>;
  maxRetry: FormControl<number>;
  timeoutSeconds: FormControl<number>;
  fileRead: FileReadPayloadForm;
  fileImport: FileImportPayloadForm;
  formFill: FormFillPayloadForm;
  email: EmailPayloadForm;
}>;

const INTEGER_PATTERN = /^\d+$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CRON_FIELD_PATTERN = /^[\d*/,\-?LW#A-Z]+$/i;

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './schedule-create-page.html',
  styleUrl: './schedule-create-page.scss',
})
export class ScheduleCreatePage {
  private readonly router = inject(Router);
  private readonly schedules = inject(ScheduleService);

  protected readonly taskTypes = Object.values(TaskType);
  protected readonly TaskType = TaskType;
  protected readonly submitting = new FormControl(false, { nonNullable: true });
  protected submitError: string | null = null;

  protected readonly form: ScheduleCreateForm = new FormGroup(
    {
      taskType: new FormControl<TaskType>(TaskType.FILE_READ, {
        nonNullable: true,
        validators: [Validators.required],
      }),
      scheduleAt: new FormControl('', {
        nonNullable: true,
        validators: [futureDateTimeValidator()],
      }),
      cronExpr: new FormControl('', {
        nonNullable: true,
        validators: [cronExpressionValidator()],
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
      fileRead: new FormGroup({
        filePath: new FormControl('', {
          nonNullable: true,
          validators: [Validators.required, trimmedLengthValidator(1, 500)],
        }),
      }),
      fileImport: new FormGroup({
        filesText: new FormControl('', {
          nonNullable: true,
          validators: [pathListValidator()],
        }),
      }),
      formFill: new FormGroup({
        template: new FormControl('', {
          nonNullable: true,
          validators: [Validators.required],
        }),
        dataJson: new FormControl('{}', {
          nonNullable: true,
          validators: [jsonObjectValidator()],
        }),
      }),
      email: new FormGroup({
        toText: new FormControl('', {
          nonNullable: true,
          validators: [emailListValidator()],
        }),
        subject: new FormControl('', {
          nonNullable: true,
          validators: [Validators.required, trimmedLengthValidator(1, 160)],
        }),
        body: new FormControl('', {
          nonNullable: true,
          validators: [Validators.required],
        }),
      }),
    },
    { validators: [singleScheduleModeValidator()] },
  );

  constructor() {
    this.activatePayloadGroup(this.form.controls.taskType.value);
    this.form.controls.taskType.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((taskType) => this.activatePayloadGroup(taskType));
  }

  protected submit() {
    this.submitError = null;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.setValue(true);
    this.schedules
      .createSchedule(this.toRequest())
      .pipe(finalize(() => this.submitting.setValue(false)))
      .subscribe({
        next: (task) => {
          void this.router.navigate(['/schedules', task?.id ?? '']);
        },
        error: () => {
          this.submitError =
            'Unable to create schedule. Check the form and try again.';
        },
      });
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
    if (
      this.form.hasError('singleScheduleMode') &&
      (this.form.controls.scheduleAt.touched ||
        this.form.controls.cronExpr.touched)
    ) {
      return 'Use either schedule time or cron expression, not both.';
    }

    return null;
  }

  private activatePayloadGroup(taskType: TaskType) {
    const groups = {
      [TaskType.FILE_READ]: this.form.controls.fileRead,
      [TaskType.FILE_IMPORT]: this.form.controls.fileImport,
      [TaskType.FORM_FILL]: this.form.controls.formFill,
      [TaskType.EMAIL]: this.form.controls.email,
    };

    Object.entries(groups).forEach(([type, group]) => {
      if (type === taskType) {
        group.enable({ emitEvent: false });
      } else {
        group.disable({ emitEvent: false });
      }
    });
  }

  private toRequest(): CreateScheduleTaskRequest {
    const value = this.form.getRawValue();
    const request: CreateScheduleTaskRequest = {
      type: value.taskType,
      payload: this.payloadFor(value.taskType),
      maxRetry: value.maxRetry,
      timeoutSeconds: value.timeoutSeconds,
    };

    if (value.scheduleAt) {
      request.scheduleAt = new Date(value.scheduleAt).toISOString();
    }

    if (value.cronExpr.trim()) {
      request.cronExpr = value.cronExpr.trim();
    }

    return request;
  }

  private payloadFor(taskType: TaskType): ApiJsonObject {
    const value = this.form.getRawValue();

    switch (taskType) {
      case TaskType.FILE_READ:
        return {
          filePath: value.fileRead.filePath.trim(),
        };
      case TaskType.FILE_IMPORT:
        return {
          files: splitList(value.fileImport.filesText),
        };
      case TaskType.FORM_FILL:
        return {
          template: value.formFill.template,
          data: JSON.parse(value.formFill.dataJson) as ApiJsonObject,
        };
      case TaskType.EMAIL:
        return {
          to: splitList(value.email.toText),
          subject: value.email.subject.trim(),
          body: value.email.body,
        };
    }
  }
}

function trimmedLengthValidator(min: number, max: number): ValidatorFn {
  return (control: AbstractControl<string>): ValidationErrors | null => {
    const length = control.value.trim().length;

    if (length < min || length > max) {
      return { trimmedLength: { min, max } };
    }

    return null;
  };
}

function futureDateTimeValidator(): ValidatorFn {
  return (control: AbstractControl<string>): ValidationErrors | null => {
    if (!control.value) {
      return null;
    }

    return new Date(control.value).getTime() > Date.now()
      ? null
      : { futureDateTime: true };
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
      : { cronExpression: true };
  };
}

function jsonObjectValidator(): ValidatorFn {
  return (control: AbstractControl<string>): ValidationErrors | null => {
    try {
      const parsed = JSON.parse(control.value);

      return typeof parsed === 'object' &&
        parsed !== null &&
        !Array.isArray(parsed)
        ? null
        : { jsonObject: true };
    } catch {
      return { jsonObject: true };
    }
  };
}

function pathListValidator(): ValidatorFn {
  return (control: AbstractControl<string>): ValidationErrors | null =>
    splitList(control.value).length > 0 ? null : { pathList: true };
}

function emailListValidator(): ValidatorFn {
  return (control: AbstractControl<string>): ValidationErrors | null => {
    const recipients = splitList(control.value);

    return recipients.length > 0 &&
      recipients.every((recipient) => EMAIL_PATTERN.test(recipient))
      ? null
      : { emailList: true };
  };
}

function singleScheduleModeValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const scheduleAt = control.get('scheduleAt')?.value;
    const cronExpr = control.get('cronExpr')?.value;

    return scheduleAt && cronExpr?.trim() ? { singleScheduleMode: true } : null;
  };
}

function splitList(value: string) {
  return value
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}
