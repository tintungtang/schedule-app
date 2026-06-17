import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NotificationHost } from './notification-host';
import { NotificationService } from './notification.service';

describe('NotificationHost', () => {
  let fixture: ComponentFixture<NotificationHost>;
  let notifications: NotificationService;

  beforeEach(async () => {
    vi.useFakeTimers();

    await TestBed.configureTestingModule({
      imports: [NotificationHost],
      providers: [NotificationService],
    }).compileComponents();

    fixture = TestBed.createComponent(NotificationHost);
    notifications = TestBed.inject(NotificationService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders notifications and dismisses them from the button', () => {
    notifications.success('Saved.');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Saved.');

    const dismissButton: HTMLButtonElement =
      fixture.nativeElement.querySelector('button');

    dismissButton.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Saved.');
  });
});
