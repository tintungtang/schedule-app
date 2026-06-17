import { Route } from '@angular/router';

export const scheduleRoutes: Route[] = [
  {
    path: '',
    loadComponent: () =>
      import('./schedules-page').then((m) => m.SchedulesPage),
  },
  {
    path: 'new',
    loadComponent: () =>
      import('./schedule-create-page').then((m) => m.ScheduleCreatePage),
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./schedule-detail-page').then((m) => m.ScheduleDetailPage),
  },
];
