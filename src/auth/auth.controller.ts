import { Body, Controller, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';

import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';
import { Public } from '../common/decorators/public.decorator';
import { JwtPayload } from '../common/types/jwt-payload.type';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RefreshTokenGuard } from './guards/refresh-token.guard';
import { AuthService } from './auth.service';

@Controller()
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService
  ) {}

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response
  ): Promise<unknown> {
    const result = await this.authService.login(dto);

    response.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: this.configService.get<string>('NODE_ENV') === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    return result;
  }

  @UseGuards(RefreshTokenGuard)
  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('auth/refresh')
  async refresh(
    @CurrentUser() user: JwtPayload & { refreshToken?: string },
    @Body() dto: RefreshTokenDto,
    @Res({ passthrough: true }) response: Response
  ): Promise<unknown> {
    const payload = {
      ...user,
      refreshToken: user.refreshToken ?? dto.refreshToken
    };

    const result = await this.authService.refresh(payload);

    response.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: this.configService.get<string>('NODE_ENV') === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    return result;
  }

  @Permissions('loan:read')
  @Post('logout')
  async logout(
    @CurrentUser() user: JwtPayload,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response
  ): Promise<unknown> {
    const result = await this.authService.logout(user);

    response.clearCookie('refreshToken');

    return {
      ...result,
      requestIp: request.ip
    };
  }
}
