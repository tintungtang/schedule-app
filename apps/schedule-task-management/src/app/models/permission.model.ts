export enum PermissionKey {
  ViewDashboard = 'dashboard:view',
  ViewSchedules = 'schedules:view',
  ManageSchedules = 'schedules:manage',
  ViewTaskExecutions = 'task-executions:view',
  ViewMonitoring = 'monitoring:view',
  ManageSettings = 'settings:manage',
}

export interface Permission {
  key: PermissionKey | string;
  label: string;
  description?: string;
}

export const APPLICATION_PERMISSIONS: readonly Permission[] = [
  {
    key: PermissionKey.ViewDashboard,
    label: 'View dashboard',
  },
  {
    key: PermissionKey.ViewSchedules,
    label: 'View schedules',
  },
  {
    key: PermissionKey.ManageSchedules,
    label: 'Manage schedules',
  },
  {
    key: PermissionKey.ViewTaskExecutions,
    label: 'View task executions',
  },
  {
    key: PermissionKey.ViewMonitoring,
    label: 'View monitoring',
  },
  {
    key: PermissionKey.ManageSettings,
    label: 'Manage settings',
  },
] as const;
