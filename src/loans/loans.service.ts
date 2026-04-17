import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { JwtPayload } from '../common/types/jwt-payload.type';
import { paginate } from '../common/utils/pagination.util';
import { RedisService } from '../redis/redis.service';
import { LoanQueryDto } from './dto/loan-query.dto';
import { LoanRecord } from './types/loan.type';
import { LoansRepository } from './loans.repository';

@Injectable()
export class LoansService {
  constructor(
    private readonly loansRepository: LoansRepository,
    private readonly redisService: RedisService,
    private readonly configService: ConfigService
  ) {}

  async getLoans(query: LoanQueryDto, user: JwtPayload): Promise<unknown> {
    const version = await this.getCacheVersion();
    const cacheKey = `loans:list:v${version}:role=${user.role}:status=${query.status ?? 'all'}:page=${query.page}:limit=${query.limit}`;

    const cached = await this.redisService.get(cacheKey);
    if (cached) {
      return JSON.parse(cached) as unknown;
    }

    const loans = await this.loansRepository.findAll();
    const filtered = query.status ? loans.filter((loan) => loan.status === query.status) : loans;
    const transformed = filtered.map((loan) => this.maskLoanForRole(loan, user.role));
    const { data, meta } = paginate(transformed, query.page, query.limit);

    const payload = { loans: data, meta };

    await this.redisService.set(
      cacheKey,
      JSON.stringify(payload),
      this.configService.get<number>('CACHE_TTL_SECONDS', 60)
    );

    return payload;
  }

  async getLoansByEmail(userEmail: string, query: LoanQueryDto, user: JwtPayload): Promise<unknown> {
    const loans = await this.loansRepository.findAll();
    const filtered = loans.filter(
      (loan) => loan.applicant.email.toLowerCase() === userEmail.toLowerCase()
    );
    const transformed = filtered.map((loan) => this.maskLoanForRole(loan, user.role));
    const { data, meta } = paginate(transformed, query.page, query.limit);

    return {
      loans: data,
      meta
    };
  }

  async getExpiredLoans(query: LoanQueryDto, user: JwtPayload): Promise<unknown> {
    const loans = await this.loansRepository.findAll();
    const now = new Date();
    const expiredLoans = loans.filter((loan) => this.parseDate(loan.maturityDate) < now);
    const transformed = expiredLoans.map((loan) => this.maskLoanForRole(loan, user.role));
    const { data, meta } = paginate(transformed, query.page, query.limit);

    return {
      loans: data,
      meta
    };
  }

  async deleteLoan(loanId: string): Promise<{ message: string }> {
    await this.loansRepository.deleteById(loanId);
    await this.bumpCacheVersion();

    return { message: `Loan ${loanId} deleted successfully` };
  }

  private maskLoanForRole(loan: LoanRecord, role: JwtPayload['role']): LoanRecord {
    if (role === 'admin' || role === 'superAdmin') {
      return loan;
    }

    return {
      ...loan,
      applicant: {
        ...loan.applicant,
        totalLoan: ''
      }
    };
  }

  private parseDate(value: string): Date {
    return new Date(value.replace(' ', 'T') + 'Z');
  }

  private async getCacheVersion(): Promise<string> {
    const key = 'loans:cache:version';
    const current = await this.redisService.get(key);

    if (current) {
      return current;
    }

    await this.redisService.set(key, '1', 86400 * 365);
    return '1';
  }

  private async bumpCacheVersion(): Promise<void> {
    const key = 'loans:cache:version';
    await this.redisService.set(key, Date.now().toString(), 86400 * 365);
  }
}
