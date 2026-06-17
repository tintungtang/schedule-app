import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { EmailPayload, EmailPayloadComponent } from './email-payload';
import {
  FileImportPayload,
  FileImportPayloadComponent,
} from './file-import-payload';
import { FileReadPayload, FileReadPayloadComponent } from './file-read-payload';
import { FormFillPayload, FormFillPayloadComponent } from './form-fill-payload';

@Component({
  imports: [
    EmailPayloadComponent,
    FileImportPayloadComponent,
    FileReadPayloadComponent,
    FormFillPayloadComponent,
    ReactiveFormsModule,
  ],
  template: `
    <app-file-read-payload [formControl]="fileRead" />
    <app-file-import-payload [formControl]="fileImport" />
    <app-email-payload [formControl]="email" />
    <app-form-fill-payload [formControl]="formFill" />
  `,
})
class PayloadHostComponent {
  readonly fileRead = new FormControl<FileReadPayload | null>(null);
  readonly fileImport = new FormControl<FileImportPayload | null>(null);
  readonly email = new FormControl<EmailPayload | null>(null);
  readonly formFill = new FormControl<FormFillPayload | null>(null);
}

describe('payload dynamic form components', () => {
  let fixture: ComponentFixture<PayloadHostComponent>;
  let host: PayloadHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PayloadHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PayloadHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('trims file read payloads and reports invalid blank paths', () => {
    const input: HTMLInputElement = fixture.nativeElement.querySelector(
      'app-file-read-payload input',
    );

    input.value = '  /tmp/report.csv  ';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(host.fileRead.value).toEqual({ filePath: '/tmp/report.csv' });
    expect(host.fileRead.valid).toBe(true);

    input.value = '   ';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(host.fileRead.invalid).toBe(true);
    expect(host.fileRead.errors).toEqual({ payload: true });
  });

  it('maps file import textarea values into a list of paths', () => {
    const textarea: HTMLTextAreaElement = fixture.nativeElement.querySelector(
      'app-file-import-payload textarea',
    );

    textarea.value = '/tmp/a.csv, /tmp/b.csv\n/tmp/c.csv';
    textarea.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(host.fileImport.value).toEqual({
      files: ['/tmp/a.csv', '/tmp/b.csv', '/tmp/c.csv'],
    });
    expect(host.fileImport.valid).toBe(true);
  });

  it('writes email payload values into the inner form and emits normalized values', () => {
    host.email.setValue({
      to: ['ops@example.com', 'dev@example.com'],
      subject: ' Initial ',
      body: 'Body',
    });
    fixture.detectChanges();

    const textareas: NodeListOf<HTMLTextAreaElement> =
      fixture.nativeElement.querySelectorAll('app-email-payload textarea');
    const subject: HTMLInputElement = fixture.nativeElement.querySelector(
      'app-email-payload input',
    );

    expect(textareas[0].value).toBe('ops@example.com\ndev@example.com');
    expect(subject.value).toBe(' Initial ');

    subject.value = ' Updated ';
    subject.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(host.email.value).toEqual({
      to: ['ops@example.com', 'dev@example.com'],
      subject: 'Updated',
      body: 'Body',
    });
  });

  it('validates form-fill JSON as an object and emits parsed data', () => {
    const textareas: NodeListOf<HTMLTextAreaElement> =
      fixture.nativeElement.querySelectorAll('app-form-fill-payload textarea');
    const template = textareas[0];
    const dataJson = textareas[1];

    template.value = 'Hello {{ name }}';
    template.dispatchEvent(new Event('input'));
    dataJson.value = '{"name":"Ada"}';
    dataJson.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(host.formFill.value).toEqual({
      template: 'Hello {{ name }}',
      data: { name: 'Ada' },
    });
    expect(host.formFill.valid).toBe(true);

    dataJson.value = '[1,2]';
    dataJson.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(host.formFill.invalid).toBe(true);
  });

  it('honors disabled state from parent controls', () => {
    host.email.disable();
    fixture.detectChanges();

    const controls: NodeListOf<HTMLInputElement | HTMLTextAreaElement> =
      fixture.nativeElement.querySelectorAll(
        'app-email-payload input, app-email-payload textarea',
      );

    expect(Array.from(controls).every((control) => control.disabled)).toBe(
      true,
    );
  });
});
