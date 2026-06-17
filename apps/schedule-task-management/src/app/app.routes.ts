import { Route } from '@angular/router';
import { authChildGuard, authGuard } from './guards/auth.guard';
import { appReadyGuard } from './guards/app-ready.guard';
import { AppLayoutComponent } from './layouts/app-layout';
import { PermissionKey } from './models/permission.model';

export const appRoutes: Route[] = [
  {
    path: 'login',
    loadComponent: () =>
      import('./features/login/login-page').then((m) => m.LoginPage),
  },
  {
    path: '',
    component: AppLayoutComponent,
    canActivate: [appReadyGuard, authGuard],
    canActivateChild: [authChildGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard',
      },
      {
        path: 'dashboard',
        data: {
          permissions: [PermissionKey.ViewDashboard],
        },
        loadComponent: () =>
          import('./features/dashboard/dashboard-page').then(
            (m) => m.DashboardPage,
          ),
      },
      {
        path: 'schedules',
        data: {
          permissions: [PermissionKey.ViewSchedules],
        },
        loadChildren: () =>
          import('./features/schedules/schedules.routes').then(
            (m) => m.scheduleRoutes,
          ),
      },
      {
        path: 'task-executions',
        data: {
          permissions: [PermissionKey.ViewTaskExecutions],
        },
        loadComponent: () =>
          import('./features/task-executions/task-executions-page').then(
            (m) => m.TaskExecutionsPage,
          ),
      },
      {
        path: 'monitoring',
        data: {
          permissions: [PermissionKey.ViewMonitoring],
        },
        loadComponent: () =>
          import('./features/monitoring/monitoring-page').then(
            (m) => m.MonitoringPage,
          ),
      },
      {
        path: 'settings',
        data: {
          permissions: [PermissionKey.ManageSettings],
        },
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
