import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { PERMISSIONS_KEY } from '../../common/decorators/permissions.decorator';
import { JwtPayload } from '../../common/types/jwt-payload.type';
import { Permission, rolePermissions } from '../../common/types/permission.type';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<Permission[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass()
    ]);

    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{ user?: JwtPayload }>();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('User context not available');
    }

    const userPermissions = rolePermissions[user.role] ?? [];
    const hasPermissions = requiredPermissions.every((permission) =>
      userPermissions.includes(permission)
    );

    if (!hasPermissions) {
      throw new ForbiddenException('Insufficient permissions for this resource');
    }

    return true;
  }
}
