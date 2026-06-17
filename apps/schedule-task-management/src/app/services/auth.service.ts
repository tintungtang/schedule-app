import { computed, Injectable, signal } from '@angular/core';

import {
  APPLICATION_PERMISSIONS,
  PermissionKey,
} from '../models/permission.model';
import { User } from '../models/user.model';

const PLACEHOLDER_USER: User = {
  id: 'local-placeholder-user',
  email: 'operator@example.local',
  displayName: 'Operations User',
  roles: ['operator'],
  permissions: APPLICATION_PERMISSIONS.map((permission) => permission.key),
  status: 'active',
};

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly currentUserSignal = signal<User | null>(PLACEHOLDER_USER);

  readonly currentUser = this.currentUserSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.currentUserSignal() !== null);
  readonly permissionKeys = computed(
    () => new Set(this.currentUserSignal()?.permissions ?? []),
  );

  hasPermission(permission: PermissionKey | string) {
    return this.permissionKeys().has(permission);
  }

  hasAllPermissions(permissions: readonly (PermissionKey | string)[] = []) {
    if (permissions.length === 0) {
      return true;
    }

    return permissions.every((permission) => this.hasPermission(permission));
  }

  canAccess(permissions: readonly (PermissionKey | string)[] = []) {
    return this.isAuthenticated() && this.hasAllPermissions(permissions);
  }

  setPlaceholderUser(user: User | null) {
    this.currentUserSignal.set(user);
  }
}
