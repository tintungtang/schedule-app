import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot } from '@angular/router';

import { PermissionKey } from '../models/permission.model';
import { AuthService } from '../services/auth.service';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: Router,
          useValue: {
            createUrlTree: vi.fn((commands: string[], extras: unknown) => ({
              commands,
              extras,
            })),
          },
        },
      ],
    });
  });

  it('allows access for the placeholder authenticated user', () => {
    const result = TestBed.runInInjectionContext(() =>
      authGuard(
        {
          data: {
            permissions: [PermissionKey.ViewDashboard],
          },
        } as unknown as ActivatedRouteSnapshot,
        { url: '/dashboard' } as RouterStateSnapshot,
      ),
    );

    expect(result).toBe(true);
  });

  it('redirects to login when access is unavailable', () => {
    const auth = TestBed.inject(AuthService);
    const router = TestBed.inject(Router);

    auth.setPlaceholderUser(null);

    const result = TestBed.runInInjectionContext(() =>
      authGuard(
        { data: {} } as ActivatedRouteSnapshot,
        { url: '/settings' } as RouterStateSnapshot,
      ),
    );

    expect(router.createUrlTree).toHaveBeenCalledWith(['/login'], {
      queryParams: {
        returnUrl: '/settings',
      },
    });
    expect(result).toEqual({
      commands: ['/login'],
      extras: {
        queryParams: {
          returnUrl: '/settings',
        },
      },
    });
  });
});
