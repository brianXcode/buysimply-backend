import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { readFile } from 'fs/promises';
import { join } from 'path';

import { StaffRecord } from './types/staff.type';

@Injectable()
export class UsersRepository {
  private readonly staffFilePath = join(process.cwd(), 'src/data', 'staffs.json');

  async findAll(): Promise<StaffRecord[]> {
    try {
      const raw = await readFile(this.staffFilePath, 'utf-8');
      return JSON.parse(raw) as StaffRecord[];
    } catch (error) {
      throw new InternalServerErrorException('Unable to load staff data');
    }
  }

  async findByEmail(email: string): Promise<StaffRecord | null> {
    const users = await this.findAll();
    return users.find((user) => user.email.toLowerCase() === email.toLowerCase()) ?? null;
  }
}
