import { Route } from '@angular/router';

export const scheduleRoutes: Route[] = [
  {
    path: '',
    loadComponent: () =>
      import('./schedules-page').then((m) => m.SchedulesPage),
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./schedule-detail-page').then((m) => m.ScheduleDetailPage),
  },
];
