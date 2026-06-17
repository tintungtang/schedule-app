import { Component, forwardRef } from '@angular/core';
import {
  FormControl,
  FormGroup,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';

import { PayloadControlValueAccessor } from './payload-control-value-accessor';
import {
  emailListValidator,
  splitList,
  trimmedLengthValidator,
} from './payload-form.utils';

export interface EmailPayload {
  to: string[];
  subject: string;
  body: string;
}

@Component({
  selector: 'app-email-payload',
  imports: [ReactiveFormsModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => EmailPayloadComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => EmailPayloadComponent),
      multi: true,
    },
  ],
  templateUrl: './email-payload.html',
  styleUrl: './email-payload.scss',
})
export class EmailPayloadComponent extends PayloadControlValueAccessor<
  EmailPayload,
  {
    toText: FormControl<string>;
    subject: FormControl<string>;
    body: FormControl<string>;
  }
> {
  protected get controls() {
    return this.form.controls;
  }

  constructor() {
    super();
    this.initializePayloadControl(
      new FormGroup({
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
    );
  }

  protected toPayload(): EmailPayload {
    return {
      to: splitList(this.controls.toText.value),
      subject: this.controls.subject.value.trim(),
      body: this.controls.body.value,
    };
  }

  protected writePayload(value: EmailPayload | null): void {
    this.form.setValue(
      {
        toText: Array.isArray(value?.to) ? value.to.join('\n') : '',
        subject: typeof value?.subject === 'string' ? value.subject : '',
        body: typeof value?.body === 'string' ? value.body : '',
      },
      { emitEvent: false },
    );
  }
}
