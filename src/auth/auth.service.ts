import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

import { PrismaService } from '../prisma/prisma.service.js';
import { AppMailService } from '../mail/app-mail.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import * as bcrypt from 'bcrypt';

export interface IssuedSessionTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  refreshExpiresIn: number;
  tokenType: 'Bearer';
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly appMailService: AppMailService,
  ) {}

  getAccessTokenTtlSeconds(): number {
    return Number(this.configService.get('JWT_EXPIRES_IN') ?? 900);
  }

  getRefreshTokenTtlSeconds(): number {
    return Number(this.configService.get('JWT_REFRESH_EXPIRES_IN') ?? 604800);
  }

  private getRefreshSecret(): string {
    const explicit = this.configService.get<string>('JWT_REFRESH_SECRET')?.trim();
    if (explicit) return explicit;
    return `${this.configService.getOrThrow<string>('JWT_SECRET')}::refresh`;
  }

  private hashRefreshToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private hashesMatch(storedHash: string, incomingToken: string): boolean {
    const incomingHash = this.hashRefreshToken(incomingToken);
    const a = Buffer.from(storedHash, 'utf8');
    const b = Buffer.from(incomingHash, 'utf8');
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  }

  async register(dto: RegisterDto): Promise<IssuedSessionTokens> {
    const email = dto.email.trim().toLowerCase();
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('Email is already registered');
    }

    const memberRole = await this.prisma.role.findUnique({
      where: { name: 'member' },
    });

    if (!memberRole) {
      throw new Error(
        'Default member role is missing. Run the permission seed.',
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        email,
        fullName: dto.fullName.trim(),
        passwordHash,
        roleId: memberRole.id,
      },
      select: {
        id: true,
        email: true,
      },
    });

    return this.issueSessionTokens(user.id, user.email);
  }

  async login(dto: LoginDto): Promise<IssuedSessionTokens> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordMatches = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.issueSessionTokens(user.id, user.email);
  }

  async refreshTokens(rawRefreshToken?: string): Promise<IssuedSessionTokens> {
    if (!rawRefreshToken) {
      throw new UnauthorizedException('Refresh token is missing');
    }

    let payload: {
      sub: number;
      email: string;
      type?: string;
      jti?: string;
    };

    try {
      payload = await this.jwtService.verifyAsync(rawRefreshToken, {
        secret: this.getRefreshSecret(),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (payload.type !== 'refresh' || !payload.sub) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        isActive: true,
        refreshTokenHash: true,
      },
    });

    if (!user || !user.isActive || !user.refreshTokenHash) {
      throw new UnauthorizedException('Session is no longer active');
    }

    if (!this.hashesMatch(user.refreshTokenHash, rawRefreshToken)) {
      // Reuse detection: invalidate stored session hash immediately
      await this.prisma.user.update({
        where: { id: user.id },
        data: { refreshTokenHash: null },
      });
      throw new UnauthorizedException('Refresh token has been revoked');
    }

    return this.issueSessionTokens(user.id, user.email);
  }

  async logout(rawRefreshToken?: string): Promise<{ message: string }> {
    if (rawRefreshToken) {
      try {
        const payload = await this.jwtService.verifyAsync<{
          sub?: number;
          type?: string;
        }>(rawRefreshToken, {
          secret: this.getRefreshSecret(),
          ignoreExpiration: true,
        });

        if (payload.type === 'refresh' && payload.sub) {
          await this.prisma.user.updateMany({
            where: { id: payload.sub },
            data: { refreshTokenHash: null },
          });
        }
      } catch {
        // Ignore malformed token on logout
      }
    }

    return { message: 'Signed out successfully' };
  }

  getClientOrigin(): string {
    return (
      this.configService.get<string>('CLIENT_URL')?.split(',')[0]?.trim() ||
      'http://localhost:3000'
    );
  }

  async buildPasswordResetLink(
    userId: number,
    email: string,
    passwordHash: string,
    expiresInSeconds = 900,
  ): Promise<{ resetToken: string; resetUrl: string }> {
    const resetToken = await this.jwtService.signAsync(
      {
        sub: userId,
        email,
        purpose: 'password-reset',
        fp: passwordHash.slice(-10),
      },
      { expiresIn: expiresInSeconds },
    );

    const clientOrigin = this.getClientOrigin();
    return {
      resetToken,
      resetUrl: `${clientOrigin}/reset-password?token=${encodeURIComponent(resetToken)}`,
    };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        fullName: true,
        isActive: true,
        passwordHash: true,
      },
    });

    if (!user) {
      throw new NotFoundException(
        'No registered account found with this email address',
      );
    }

    if (!user.isActive) {
      throw new BadRequestException(
        'This account is inactive. Please contact your workspace administrator.',
      );
    }

    const { resetUrl } = await this.buildPasswordResetLink(
      user.id,
      user.email,
      user.passwordHash,
      900,
    );

    await this.appMailService.sendPasswordResetEmail({
      to: user.email,
      fullName: user.fullName,
      resetPasswordUrl: resetUrl,
    });

    return {
      message: 'Password reset link has been sent to your email address.',
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    let payload: {
      sub: number;
      email: string;
      purpose?: string;
      fp?: string;
    };

    try {
      payload = await this.jwtService.verifyAsync(dto.token);
    } catch {
      throw new BadRequestException('Invalid or expired password reset token');
    }

    if (payload.purpose !== 'password-reset' || !payload.sub) {
      throw new BadRequestException('Invalid password reset token');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        isActive: true,
        passwordHash: true,
      },
    });

    if (
      !user ||
      !user.isActive ||
      user.passwordHash.slice(-10) !== payload.fp
    ) {
      throw new BadRequestException(
        'This reset token has expired or has already been used',
      );
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 12);

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        refreshTokenHash: null,
      },
    });

    return {
      message: 'Password reset successfully. You can now sign in.',
    };
  }

  async updateProfile(userId: number, dto: UpdateProfileDto) {
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.fullName !== undefined ? { fullName: dto.fullName.trim() } : {}),
        ...(dto.avatarUrl !== undefined
          ? { avatarUrl: dto.avatarUrl || null }
          : {}),
        ...(dto.gender !== undefined ? { gender: dto.gender || null } : {}),
        ...(dto.dateOfBirth !== undefined
          ? {
              dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : null,
            }
          : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone?.trim() || null } : {}),
        ...(dto.jobTitle !== undefined
          ? { jobTitle: dto.jobTitle?.trim() || null }
          : {}),
        ...(dto.location !== undefined
          ? { location: dto.location?.trim() || null }
          : {}),
        ...(dto.bio !== undefined ? { bio: dto.bio?.trim() || null } : {}),
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        gender: true,
        dateOfBirth: true,
        phone: true,
        jobTitle: true,
        location: true,
        bio: true,
        role: {
          select: {
            name: true,
            roles: {
              select: {
                permission: {
                  select: { code: true },
                },
              },
            },
          },
        },
      },
    });

    return {
      id: updated.id,
      email: updated.email,
      fullName: updated.fullName,
      avatarUrl: updated.avatarUrl,
      gender: updated.gender,
      dateOfBirth: updated.dateOfBirth
        ? updated.dateOfBirth.toISOString().slice(0, 10)
        : null,
      phone: updated.phone,
      jobTitle: updated.jobTitle,
      location: updated.location,
      bio: updated.bio,
      role: updated.role.name,
      permissions: updated.role.roles.map((item) => item.permission.code),
    };
  }

  private async issueSessionTokens(
    userId: number,
    email: string,
  ): Promise<IssuedSessionTokens> {
    const expiresIn = this.getAccessTokenTtlSeconds();
    const refreshExpiresIn = this.getRefreshTokenTtlSeconds();

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        { sub: userId, email, type: 'access' },
        { expiresIn },
      ),
      this.jwtService.signAsync(
        { sub: userId, email, type: 'refresh', jti: randomUUID() },
        {
          secret: this.getRefreshSecret(),
          expiresIn: refreshExpiresIn,
        },
      ),
    ]);

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        refreshTokenHash: this.hashRefreshToken(refreshToken),
      },
    });

    return {
      accessToken,
      refreshToken,
      expiresIn,
      refreshExpiresIn,
      tokenType: 'Bearer',
    };
  }
}
