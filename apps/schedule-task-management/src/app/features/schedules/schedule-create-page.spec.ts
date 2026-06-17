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
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('validates only the selected payload group', () => {
    const form = component['form'];

    form.controls.fileRead.controls.filePath.setValue('/tmp/example.txt');
    expect(form.controls.fileRead.enabled).toBe(true);
    expect(form.controls.fileImport.disabled).toBe(true);

    form.controls.taskType.setValue(TaskType.EMAIL);

    expect(form.controls.fileRead.disabled).toBe(true);
    expect(form.controls.email.enabled).toBe(true);
    expect(form.valid).toBe(false);

    form.controls.email.patchValue({
      toText: 'ops@example.com',
      subject: 'Status',
      body: 'Done',
    });

    expect(form.valid).toBe(true);
  });

  it('submits a typed create request for the active task type', () => {
    const form = component['form'];
    form.controls.fileRead.controls.filePath.setValue('/tmp/example.txt');

    component['submit']();

    expect(scheduleService.createSchedule).toHaveBeenCalledWith({
      type: TaskType.FILE_READ,
      payload: { filePath: '/tmp/example.txt' },
      maxRetry: 3,
      timeoutSeconds: 300,
    });
  });
});
