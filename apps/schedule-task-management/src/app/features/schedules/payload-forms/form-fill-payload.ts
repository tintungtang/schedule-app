import { Component, forwardRef } from '@angular/core';
import {
  FormControl,
  FormGroup,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';

import { ApiJsonObject } from '../../../models/schedule-task.model';
import { PayloadControlValueAccessor } from './payload-control-value-accessor';
import { jsonObjectValidator, readJsonObject } from './payload-form.utils';

export interface FormFillPayload {
  template: string;
  data: ApiJsonObject;
}

@Component({
  selector: 'app-form-fill-payload',
  imports: [ReactiveFormsModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FormFillPayloadComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => FormFillPayloadComponent),
      multi: true,
    },
  ],
  templateUrl: './form-fill-payload.html',
  styleUrl: './form-fill-payload.scss',
})
export class FormFillPayloadComponent extends PayloadControlValueAccessor<
  FormFillPayload,
  {
    template: FormControl<string>;
    dataJson: FormControl<string>;
  }
> {
  protected get controls() {
    return this.form.controls;
  }

  constructor() {
    super();
    this.initializePayloadControl(
      new FormGroup({
        template: new FormControl('', {
          nonNullable: true,
          validators: [Validators.required],
        }),
        dataJson: new FormControl('{}', {
          nonNullable: true,
          validators: [jsonObjectValidator()],
        }),
      }),
    );
  }

  protected toPayload(): FormFillPayload {
    return {
      template: this.controls.template.value,
      data: readJsonObject(this.controls.dataJson.value),
    };
  }

  protected writePayload(value: FormFillPayload | null): void {
    this.form.setValue(
      {
        template: typeof value?.template === 'string' ? value.template : '',
        dataJson: value?.data ? JSON.stringify(value.data, null, 2) : '{}',
      },
      { emitEvent: false },
    );
  }
}
