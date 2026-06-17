import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import {
  ScheduleTask,
  TaskStatus,
  TaskType,
} from '../../models/schedule-task.model';
import { ScheduleStore } from '../../services/schedule.store';
import { ScheduleCreatePage } from './schedule-create-page';

describe('ScheduleCreatePage', () => {
  let component: ScheduleCreatePage;
  let fixture: ComponentFixture<ScheduleCreatePage>;
  const task: ScheduleTask = {
    id: 'task_1',
    type: TaskType.FILE_READ,
    status: TaskStatus.PENDING,
    payload: { filePath: '/tmp/example.txt' },
    scheduleAt: null,
    cronExpr: null,
    idempotencyKey: null,
    retryCount: 0,
    maxRetry: 3,
    retryDelaySeconds: 60,
    timeoutSeconds: 300,
    createdAt: '2026-06-17T00:00:00.000Z',
    updatedAt: '2026-06-17T00:00:00.000Z',
  };

  const scheduleStore = {
    createTask: vi.fn(() => Promise.resolve(task)),
  };

  beforeEach(async () => {
    scheduleStore.createTask.mockClear();

    await TestBed.configureTestingModule({
      imports: [ScheduleCreatePage],
      providers: [
        provideRouter([]),
        { provide: ScheduleStore, useValue: scheduleStore },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ScheduleCreatePage);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('validates the selected payload component', () => {
    const form = component['form'];

    expect(
      fixture.nativeElement.querySelector('app-file-read-payload'),
    ).not.toBe(null);
    expect(form.valid).toBe(false);

    form.controls.payload.setValue({ filePath: '/tmp/example.txt' });
    fixture.detectChanges();
    expect(form.valid).toBe(true);

    form.controls.taskType.setValue(TaskType.EMAIL);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-file-read-payload')).toBe(
      null,
    );
    expect(fixture.nativeElement.querySelector('app-email-payload')).not.toBe(
      null,
    );
    expect(form.controls.payload.value).toEqual({
      to: [],
      subject: '',
      body: '',
    });
    expect(form.valid).toBe(false);

    form.controls.payload.setValue({
      to: ['ops@example.com'],
      subject: 'Status',
      body: 'Done',
    });
    fixture.detectChanges();

    expect(form.valid).toBe(true);
  });

  it('submits a typed create request for the active task type', async () => {
    const form = component['form'];
    form.controls.payload.setValue({ filePath: '/tmp/example.txt' });
    fixture.detectChanges();

    await component['submit']();

    expect(scheduleStore.createTask).toHaveBeenCalledWith({
      type: TaskType.FILE_READ,
      payload: { filePath: '/tmp/example.txt' },
      maxRetry: 3,
      timeoutSeconds: 300,
    });
  });

  it('requires scheduleAt values to be in the future', () => {
    const form = component['form'];

    form.controls.payload.setValue({ filePath: '/tmp/example.txt' });
    form.controls.scheduleAt.setValue('2000-01-01T00:00');
    form.controls.scheduleAt.markAsTouched();
    fixture.detectChanges();

    expect(form.controls.scheduleAt.hasError('futureDateTime')).toBe(true);
    expect(form.valid).toBe(false);
    expect(fixture.nativeElement.textContent).toContain(
      'Schedule time must be in the future.',
    );
  });

  it('validates cron expressions and prevents mixing one-off and cron schedules', () => {
    const form = component['form'];

    form.controls.payload.setValue({ filePath: '/tmp/example.txt' });
    component['setAdvancedCronExpr'](true);
    fixture.detectChanges();

    form.controls.cronExpr.setValue('* *');
    form.controls.cronExpr.markAsTouched();
    fixture.detectChanges();

    expect(form.controls.cronExpr.hasError('cronExpression')).toBe(true);
    expect(fixture.nativeElement.textContent).toContain(
      'Enter a valid 5-field cron expression.',
    );

    form.controls.cronExpr.setValue('*/15 * * * *');
    form.controls.scheduleAt.setValue('2099-01-01T10:30');
    form.controls.scheduleAt.markAsTouched();
    fixture.detectChanges();

    expect(form.hasError('singleScheduleMode')).toBe(true);
    expect(fixture.nativeElement.textContent).toContain(
      'Use either schedule time or cron expression, not both.',
    );
  });

  it('clears the schedule mode error when cron is cleared', () => {
    const form = component['form'];

    form.controls.payload.setValue({ filePath: '/tmp/example.txt' });
    form.controls.scheduleAt.setValue('2099-01-01T10:30');
    form.controls.scheduleAt.markAsTouched();
    component['setCronExpr']('*/15 * * * *');
    component['markCronExprTouched']();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Use either schedule time or cron expression, not both.',
    );

    component['setCronExpr']('');
    fixture.detectChanges();

    expect(form.hasError('singleScheduleMode')).toBe(false);
    expect(fixture.nativeElement.textContent).not.toContain(
      'Use either schedule time or cron expression, not both.',
    );
  });

  it('uses cron presets by default and exposes advanced custom expressions', () => {
    const form = component['form'];
    const cronSelect: HTMLSelectElement = fixture.nativeElement.querySelector(
      '[data-testid="cron-preset"]',
    );

    expect(cronSelect).not.toBe(null);
    expect(
      Array.from(cronSelect.options).map((option) => option.textContent),
    ).toEqual([
      'No recurring schedule',
      '1 Minute',
      '5 Minutes',
      '15 Minutes',
      '1 Hour',
    ]);

    component['setAdvancedCronExpr'](true);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[data-testid="cron-expression"]'),
    ).not.toBe(null);

    form.controls.cronExpr.setValue('0 9 * * 1');
    component['setAdvancedCronExpr'](false);
    fixture.detectChanges();

    expect(form.controls.cronExpr.value).toBe('');
  });

  it('includes future scheduleAt and trimmed cron values in create requests', async () => {
    const form = component['form'];
    const scheduleAt = '2099-01-01T10:30';

    form.controls.payload.setValue({ filePath: '/tmp/example.txt' });
    form.controls.scheduleAt.setValue(scheduleAt);
    fixture.detectChanges();

    await component['submit']();

    expect(scheduleStore.createTask).toHaveBeenCalledWith(
      expect.objectContaining({
        scheduleAt: new Date(scheduleAt).toISOString(),
      }),
    );

    scheduleStore.createTask.mockClear();
    form.controls.scheduleAt.setValue('');
    component['setAdvancedCronExpr'](true);
    form.controls.cronExpr.setValue('  */15 * * * *  ');
    fixture.detectChanges();

    await component['submit']();

    expect(scheduleStore.createTask).toHaveBeenCalledWith(
      expect.objectContaining({
        cronExpr: '*/15 * * * *',
      }),
    );
  });

  it('shows a submit error and resets submitting when create fails', async () => {
    scheduleStore.createTask.mockRejectedValueOnce(new Error('Nope'));
    const form = component['form'];

    form.controls.payload.setValue({ filePath: '/tmp/example.txt' });
    fixture.detectChanges();

    await component['submit']();

    expect(component['submitting'].value).toBe(false);
    expect(component['submitError']).toBe(
      'Unable to create schedule. Check the form and try again.',
    );
  });
});
