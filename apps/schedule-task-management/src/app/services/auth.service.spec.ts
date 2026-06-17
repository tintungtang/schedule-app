import { TestBed } from '@angular/core/testing';

import { PermissionKey } from '../models/permission.model';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({});
  });

  it('starts with a placeholder authenticated user', () => {
    const auth = TestBed.inject(AuthService);

    expect(auth.isAuthenticated()).toBe(true);
    expect(auth.currentUser()?.displayName).toBe('Operations User');
    expect(auth.hasPermission(PermissionKey.ViewDashboard)).toBe(true);
  });

  it('checks required permissions before allowing access', () => {
    const auth = TestBed.inject(AuthService);

    auth.setPlaceholderUser({
      id: 'limited-user',
      email: 'limited@example.local',
      displayName: 'Limited User',
      roles: ['viewer'],
      permissions: [PermissionKey.ViewDashboard],
      status: 'active',
    });

    expect(auth.canAccess([PermissionKey.ViewDashboard])).toBe(true);
    expect(auth.canAccess([PermissionKey.ManageSettings])).toBe(false);
  });
});
