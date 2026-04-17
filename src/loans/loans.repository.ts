import {
  Injectable,
  InternalServerErrorException,
  NotFoundException
} from '@nestjs/common';
import { readFile, writeFile } from 'fs/promises';
import { join } from 'path';

import { LoanRecord } from './types/loan.type';

@Injectable()
export class LoansRepository {
  private readonly loansFilePath = join(process.cwd(), 'src/data', 'loans.json');

  async findAll(): Promise<LoanRecord[]> {
    try {
      const raw = await readFile(this.loansFilePath, 'utf-8');
      return JSON.parse(raw) as LoanRecord[];
    } catch (_error) {
      throw new InternalServerErrorException('Unable to load loans data');
    }
  }

  async deleteById(loanId: string): Promise<void> {
    const loans = await this.findAll();
    const initialSize = loans.length;

    const nextLoans = loans.filter((loan) => loan.id !== loanId);

    if (nextLoans.length === initialSize) {
      throw new NotFoundException(`Loan with id ${loanId} does not exist`);
    }

    await writeFile(this.loansFilePath, JSON.stringify(nextLoans, null, 2));
  }
}
