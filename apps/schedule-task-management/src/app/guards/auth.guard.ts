import { inject } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  CanActivateChildFn,
  CanActivateFn,
  Router,
  RouterStateSnapshot,
} from '@angular/router';

import { PermissionKey } from '../models/permission.model';
import { AuthService } from '../services/auth.service';

export interface AuthRouteData {
  permissions?: readonly (PermissionKey | string)[];
}

const authorize = (route: ActivatedRouteSnapshot, state: RouterStateSnapshot) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const permissions = (route.data as AuthRouteData).permissions ?? [];

  if (auth.canAccess(permissions)) {
    return true;
  }

  return router.createUrlTree(['/login'], {
    queryParams: {
      returnUrl: state.url,
    },
  });
};

export const authGuard: CanActivateFn = (route, state) =>
  authorize(route, state);

export const authChildGuard: CanActivateChildFn = (route, state) =>
  authorize(route, state);
