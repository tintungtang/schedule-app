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
import { trimmedLengthValidator } from './payload-form.utils';

export interface FileReadPayload {
  filePath: string;
}

@Component({
  selector: 'app-file-read-payload',
  imports: [ReactiveFormsModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FileReadPayloadComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => FileReadPayloadComponent),
      multi: true,
    },
  ],
  templateUrl: './file-read-payload.html',
  styleUrl: './file-read-payload.scss',
})
export class FileReadPayloadComponent extends PayloadControlValueAccessor<
  FileReadPayload,
  {
    filePath: FormControl<string>;
  }
> {
  protected get controls() {
    return this.form.controls;
  }

  constructor() {
    super();
    this.initializePayloadControl(
      new FormGroup({
        filePath: new FormControl('', {
          nonNullable: true,
          validators: [Validators.required, trimmedLengthValidator(1, 500)],
        }),
      }),
    );
  }

  protected toPayload(): FileReadPayload {
    return {
      filePath: this.controls.filePath.value.trim(),
    };
  }

  protected writePayload(value: FileReadPayload | null): void {
    this.form.setValue(
      {
        filePath: typeof value?.filePath === 'string' ? value.filePath : '',
      },
      { emitEvent: false },
    );
  }
}
