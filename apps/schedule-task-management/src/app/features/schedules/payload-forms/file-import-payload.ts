import { Component, forwardRef } from '@angular/core';
import {
  FormControl,
  FormGroup,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
} from '@angular/forms';

import { PayloadControlValueAccessor } from './payload-control-value-accessor';
import { pathListValidator, splitList } from './payload-form.utils';

export interface FileImportPayload {
  files: string[];
}

@Component({
  selector: 'app-file-import-payload',
  imports: [ReactiveFormsModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FileImportPayloadComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => FileImportPayloadComponent),
      multi: true,
    },
  ],
  templateUrl: './file-import-payload.html',
  styleUrl: './file-import-payload.scss',
})
export class FileImportPayloadComponent extends PayloadControlValueAccessor<
  FileImportPayload,
  {
    filesText: FormControl<string>;
  }
> {
  protected get controls() {
    return this.form.controls;
  }

  constructor() {
    super();
    this.initializePayloadControl(
      new FormGroup({
        filesText: new FormControl('', {
          nonNullable: true,
          validators: [pathListValidator()],
        }),
      }),
    );
  }

  protected toPayload(): FileImportPayload {
    return {
      files: splitList(this.controls.filesText.value),
    };
  }

  protected writePayload(value: FileImportPayload | null): void {
    this.form.setValue(
      {
        filesText: Array.isArray(value?.files) ? value.files.join('\n') : '',
      },
      { emitEvent: false },
    );
  }
}
