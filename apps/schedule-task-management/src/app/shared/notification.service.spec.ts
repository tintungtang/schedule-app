import { TestBed } from '@angular/core/testing';

import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    vi.useFakeTimers();

    TestBed.configureTestingModule({
      providers: [NotificationService],
    });

    service = TestBed.inject(NotificationService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('adds success and error notifications with incrementing ids', () => {
    service.success('Saved.');
    service.error('Failed.');

    expect(service.notifications()).toEqual([
      { id: 1, kind: 'success', message: 'Saved.' },
      { id: 2, kind: 'error', message: 'Failed.' },
    ]);
  });

  it('dismisses notifications manually and automatically', () => {
    service.success('Saved.');
    service.error('Failed.');

    service.dismiss(1);

    expect(service.notifications()).toEqual([
      { id: 2, kind: 'error', message: 'Failed.' },
    ]);

    vi.advanceTimersByTime(5000);

    expect(service.notifications()).toEqual([]);
  });
});
