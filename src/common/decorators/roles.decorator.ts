import { SetMetadata } from '@nestjs/common';

import { StaffRole } from '../types/jwt-payload.type';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: StaffRole[]): ReturnType<typeof SetMetadata> =>
  SetMetadata(ROLES_KEY, roles);
