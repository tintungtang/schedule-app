import { Route } from '@angular/router';
import { appReadyGuard } from './guards/app-ready.guard';
import { AppLayoutComponent } from './layouts/app-layout';

export const appRoutes: Route[] = [
  {
    path: '',
    component: AppLayoutComponent,
    canActivate: [appReadyGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard',
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard-page').then(
            (m) => m.DashboardPage,
          ),
      },
      {
        path: 'schedules',
        loadChildren: () =>
          import('./features/schedules/schedules.routes').then(
            (m) => m.scheduleRoutes,
          ),
      },
      {
        path: 'task-executions',
        loadComponent: () =>
          import('./features/task-executions/task-executions-page').then(
            (m) => m.TaskExecutionsPage,
          ),
      },
      {
        path: 'monitoring',
        loadComponent: () =>
          import('./features/monitoring/monitoring-page').then(
            (m) => m.MonitoringPage,
          ),
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/settings/settings-page').then(
            (m) => m.SettingsPage,
          ),
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];
