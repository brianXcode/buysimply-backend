export type StaffRole = 'staff' | 'admin' | 'superAdmin';

export interface JwtPayload {
  sub: number;
  email: string;
  role: StaffRole;
  sessionId: string;
  tokenType: 'access' | 'refresh';
}
