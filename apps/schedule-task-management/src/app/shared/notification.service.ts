import { Injectable, signal } from '@angular/core';

export type NotificationKind = 'success' | 'error';

export interface AppNotification {
  id: number;
  kind: NotificationKind;
  message: string;
}

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private readonly notificationsSignal = signal<AppNotification[]>([]);
  private nextId = 1;

  readonly notifications = this.notificationsSignal.asReadonly();

  success(message: string) {
    this.show('success', message);
  }

  error(message: string) {
    this.show('error', message);
  }

  dismiss(id: number) {
    this.notificationsSignal.update((notifications) =>
      notifications.filter((notification) => notification.id !== id),
    );
  }

  private show(kind: NotificationKind, message: string) {
    const id = this.nextId++;

    this.notificationsSignal.update((notifications) => [
      ...notifications,
      { id, kind, message },
    ]);
    window.setTimeout(() => this.dismiss(id), 5000);
  }
}
