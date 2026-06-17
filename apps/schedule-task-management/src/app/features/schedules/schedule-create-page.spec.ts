import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import {
  ScheduleTask,
  TaskStatus,
  TaskType,
} from '../../models/schedule-task.model';
import { ScheduleService } from '../../services/schedule.service';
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

  const scheduleService = {
    createSchedule: vi.fn(() => of(task)),
  };

  beforeEach(async () => {
    scheduleService.createSchedule.mockClear();

    await TestBed.configureTestingModule({
      imports: [ScheduleCreatePage],
      providers: [
        provideRouter([]),
        { provide: ScheduleService, useValue: scheduleService },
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

  it('submits a typed create request for the active task type', () => {
    const form = component['form'];
    form.controls.payload.setValue({ filePath: '/tmp/example.txt' });
    fixture.detectChanges();

    component['submit']();

    expect(scheduleService.createSchedule).toHaveBeenCalledWith({
      type: TaskType.FILE_READ,
      payload: { filePath: '/tmp/example.txt' },
      maxRetry: 3,
      timeoutSeconds: 300,
    });
  });
});
