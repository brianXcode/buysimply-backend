import { SetMetadata } from '@nestjs/common';

import { Permission } from '../types/permission.type';

export const PERMISSIONS_KEY = 'permissions';
export const Permissions = (...permissions: Permission[]): ReturnType<typeof SetMetadata> =>
  SetMetadata(PERMISSIONS_KEY, permissions);
