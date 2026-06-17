import { PermissionKey } from './permission.model';

export type UserStatus = 'active' | 'inactive' | 'invited';

export interface User {
  id: string;
  email: string;
  displayName: string;
  roles: readonly string[];
  permissions: readonly (PermissionKey | string)[];
  status: UserStatus;
  avatarUrl?: string;
  metadata?: Record<string, unknown>;
}
