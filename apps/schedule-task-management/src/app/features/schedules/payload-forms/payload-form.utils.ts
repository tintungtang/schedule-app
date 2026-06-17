import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

import { ApiJsonObject } from '../../../models/schedule-task.model';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function trimmedLengthValidator(min: number, max: number): ValidatorFn {
  return (control: AbstractControl<string>): ValidationErrors | null => {
    const length = control.value.trim().length;

    if (length < min || length > max) {
      return { trimmedLength: { min, max } };
    }

    return null;
  };
}

export function jsonObjectValidator(): ValidatorFn {
  return (control: AbstractControl<string>): ValidationErrors | null => {
    try {
      const parsed = JSON.parse(control.value);

      return isJsonObject(parsed) ? null : { jsonObject: true };
    } catch {
      return { jsonObject: true };
    }
  };
}

export function pathListValidator(): ValidatorFn {
  return (control: AbstractControl<string>): ValidationErrors | null =>
    splitList(control.value).length > 0 ? null : { pathList: true };
}

export function emailListValidator(): ValidatorFn {
  return (control: AbstractControl<string>): ValidationErrors | null => {
    const recipients = splitList(control.value);

    return recipients.length > 0 &&
      recipients.every((recipient) => EMAIL_PATTERN.test(recipient))
      ? null
      : { emailList: true };
  };
}

export function splitList(value: string) {
  return value
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function readJsonObject(value: string): ApiJsonObject {
  try {
    const parsed: unknown = JSON.parse(value);

    return isJsonObject(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function isJsonObject(value: unknown): value is ApiJsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
