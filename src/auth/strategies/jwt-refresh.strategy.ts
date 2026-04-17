import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { JwtPayload } from '../../common/types/jwt-payload.type';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        (request: Request) => request.cookies?.refreshToken as string | null
      ]),
      passReqToCallback: true,
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_REFRESH_SECRET', 'refresh-secret')
    });
  }

  validate(request: Request, payload: JwtPayload): JwtPayload & { refreshToken?: string } {
    const refreshToken =
      (request.cookies?.refreshToken as string | undefined) ??
      (request.headers.authorization?.replace('Bearer ', '') || undefined);

    return {
      ...payload,
      refreshToken
    };
  }
}
