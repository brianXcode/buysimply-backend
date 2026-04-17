import {
  Controller,
  Delete,
  Get,
  Param,
  Query,
  UseInterceptors
} from '@nestjs/common';

import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtPayload } from '../common/types/jwt-payload.type';
import { IdempotencyInterceptor } from '../idempotency/idempotency.interceptor';
import { LoanQueryDto } from './dto/loan-query.dto';
import { LoansService } from './loans.service';

@Controller()
export class LoansController {
  constructor(private readonly loansService: LoansService) {}

  @Permissions('loan:read')
  @Get('loans')
  async getLoans(@Query() query: LoanQueryDto, @CurrentUser() user: JwtPayload): Promise<unknown> {
    return this.loansService.getLoans(query, user);
  }

  @Permissions('loan:read')
  @Get('loans/:userEmail/get')
  async getUserLoans(
    @Param('userEmail') userEmail: string,
    @Query() query: LoanQueryDto,
    @CurrentUser() user: JwtPayload
  ): Promise<unknown> {
    return this.loansService.getLoansByEmail(userEmail, query, user);
  }

  @Permissions('loan:read')
  @Get('loans/expired')
  async getExpiredLoans(
    @Query() query: LoanQueryDto,
    @CurrentUser() user: JwtPayload
  ): Promise<unknown> {
    return this.loansService.getExpiredLoans(query, user);
  }

  @Roles('superAdmin')
  @Permissions('loan:delete')
  @UseInterceptors(IdempotencyInterceptor)
  @Delete('loan/:loanId/delete')
  async deleteLoan(@Param('loanId') loanId: string): Promise<unknown> {
    return this.loansService.deleteLoan(loanId);
  }
}
