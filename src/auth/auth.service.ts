import {
  Injectable,
  Logger,
  UnauthorizedException
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash } from 'crypto';
import { v4 as uuidv4 } from 'uuid';

import { JwtPayload } from '../common/types/jwt-payload.type';
import { RedisService } from '../redis/redis.service';
import { StaffRecord } from '../users/types/staff.type';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly redisService: RedisService
  ) {}

  async login(dto: LoginDto): Promise<LoginResponse> {
    const user = await this.validateUser(dto.email, dto.password);
    const sessionId = uuidv4();

    const accessToken = await this.signToken(user, sessionId, 'access');
    const refreshToken = await this.signToken(user, sessionId, 'refresh');

    await this.storeRefreshToken(user.id, sessionId, refreshToken);

    this.logger.log(`User logged in: ${user.email}`);

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRES_IN', '15m')
    };
  }

  async logout(payload: JwtPayload): Promise<{ message: string }> {
    await this.redisService.del(this.refreshTokenKey(payload.sub, payload.sessionId));
    this.logger.log(`User logged out: ${payload.email}`);
    return { message: 'Logout successful' };
  }

  async refresh(payload: JwtPayload & { refreshToken?: string }): Promise<LoginResponse> {
    const providedToken = payload.refreshToken;

    if (!providedToken) {
      throw new UnauthorizedException('Refresh token is required');
    }

    const key = this.refreshTokenKey(payload.sub, payload.sessionId);
    const storedHash = await this.redisService.get(key);

    if (!storedHash || storedHash !== this.hashToken(providedToken)) {
      throw new UnauthorizedException('Invalid refresh token session');
    }

    const user = await this.usersService.findByEmail(payload.email);
    if (!user) {
      throw new UnauthorizedException('User no longer exists');
    }

    const nextSessionId = uuidv4();
    const accessToken = await this.signToken(user, nextSessionId, 'access');
    const refreshToken = await this.signToken(user, nextSessionId, 'refresh');

    await this.redisService.del(key);
    await this.storeRefreshToken(user.id, nextSessionId, refreshToken);

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRES_IN', '15m')
    };
  }

  private async validateUser(email: string, password: string): Promise<StaffRecord> {
    const user = await this.usersService.findByEmail(email);

    if (!user || user.password !== password) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return user;
  }

  private async signToken(
    user: StaffRecord,
    sessionId: string,
    tokenType: 'access' | 'refresh'
  ): Promise<string> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      sessionId,
      tokenType
    };

    const secret =
      tokenType === 'access'
        ? this.configService.get<string>('JWT_ACCESS_SECRET', 'access-secret')
        : this.configService.get<string>('JWT_REFRESH_SECRET', 'refresh-secret');

    const expiresIn =
      tokenType === 'access'
        ? this.configService.get<string>('JWT_ACCESS_EXPIRES_IN', '15m')
        : this.configService.get<string>('JWT_REFRESH_EXPIRES_IN', '7d');

    return this.jwtService.signAsync(payload, { secret, expiresIn });
  }

  private async storeRefreshToken(userId: number, sessionId: string, token: string): Promise<void> {
    const ttl = this.durationToSeconds(
      this.configService.get<string>('JWT_REFRESH_EXPIRES_IN', '7d')
    );
    await this.redisService.set(this.refreshTokenKey(userId, sessionId), this.hashToken(token), ttl);
  }

  private refreshTokenKey(userId: number, sessionId: string): string {
    return `auth:refresh:${userId}:${sessionId}`;
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private durationToSeconds(duration: string): number {
    const match = duration.match(/^(\d+)([smhd])$/i);
    if (!match) {
      return 604800;
    }

    const value = Number(match[1]);
    const unit = match[2].toLowerCase();

    switch (unit) {
      case 's':
        return value;
      case 'm':
        return value * 60;
      case 'h':
        return value * 3600;
      case 'd':
        return value * 86400;
      default:
        return 604800;
    }
  }
}
