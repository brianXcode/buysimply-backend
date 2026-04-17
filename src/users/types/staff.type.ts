import { StaffRole } from '../../common/types/jwt-payload.type';

export interface StaffRecord {
  id: number;
  name: string;
  email: string;
  role: StaffRole;
  password: string;
}
