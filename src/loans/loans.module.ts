import { Module } from '@nestjs/common';

import { IdempotencyModule } from '../idempotency/idempotency.module';
import { LoansController } from './loans.controller';
import { LoansRepository } from './loans.repository';
import { LoansService } from './loans.service';

@Module({
  imports: [IdempotencyModule],
  controllers: [LoansController],
  providers: [LoansRepository, LoansService]
})
export class LoansModule {}
