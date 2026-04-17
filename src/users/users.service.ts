import { Injectable } from '@nestjs/common';

import { StaffRecord } from './types/staff.type';
import { UsersRepository } from './users.repository';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async findByEmail(email: string): Promise<StaffRecord | null> {
    return this.usersRepository.findByEmail(email);
  }
}
