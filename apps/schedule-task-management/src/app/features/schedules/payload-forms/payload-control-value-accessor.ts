import { Directive, OnDestroy } from '@angular/core';
import {
  AbstractControl,
  ControlValueAccessor,
  FormGroup,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import { Subscription } from 'rxjs';

@Directive()
export abstract class PayloadControlValueAccessor<
    TPayload,
    TControls extends Record<string, AbstractControl>,
  >
  implements ControlValueAccessor, Validator, OnDestroy
{
  protected form!: FormGroup<TControls>;

  private subscription?: Subscription;
  private onChange: (value: TPayload) => void = () => undefined;
  private onTouched: () => void = () => undefined;
  private onValidatorChange: () => void = () => undefined;
  private writingValue = false;

  protected initializePayloadControl(form: FormGroup<TControls>) {
    this.form = form;
    this.subscription = this.form.valueChanges.subscribe(() => {
      if (this.writingValue) {
        return;
      }

      this.onChange(this.toPayload());
      this.onValidatorChange();
    });
  }

  writeValue(value: TPayload | null): void {
    this.writingValue = true;
    this.writePayload(value);
    this.writingValue = false;
    this.onValidatorChange();
  }

  registerOnChange(fn: (value: TPayload) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    if (isDisabled) {
      this.form.disable({ emitEvent: false });
    } else {
      this.form.enable({ emitEvent: false });
    }
  }

  validate(): ValidationErrors | null {
    return this.form.valid ? null : { payload: true };
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }

  protected touch() {
    this.onTouched();
  }

  protected errorFor(control: AbstractControl | null, label: string) {
    if (!control || !(control.touched || control.dirty) || !control.errors) {
      return null;
    }

    if (control.hasError('required')) {
      return `${label} is required.`;
    }

    if (control.hasError('trimmedLength')) {
      return `${label} cannot be blank.`;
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

  protected abstract toPayload(): TPayload;

  protected abstract writePayload(value: TPayload | null): void;
}
