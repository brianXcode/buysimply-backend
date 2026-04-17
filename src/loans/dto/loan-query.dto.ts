import { IsIn, IsOptional } from 'class-validator';

import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class LoanQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(['pending', 'active'])
  status?: 'pending' | 'active';
}
