import { StaffRole } from './jwt-payload.type';

export type Permission = 'loan:read' | 'loan:read-total' | 'loan:delete';

export const rolePermissions: Record<StaffRole, Permission[]> = {
  staff: ['loan:read'],
  admin: ['loan:read', 'loan:read-total'],
  superAdmin: ['loan:read', 'loan:read-total', 'loan:delete']
};
