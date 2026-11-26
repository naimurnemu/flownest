import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

import { PrismaService } from '../prisma/prisma.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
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
        email: dto.email,
        fullName: dto.fullName,
        passwordHash,
        roleId: memberRole.id,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: {
          select: { name: true },
        },
      },
    });

    return this.createToken(user.id, user.email);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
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

    return this.createToken(user.id, user.email);
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        isActive: true,
        passwordHash: true,
      },
    });

    const genericMessage =
      'If an account exists for this email, we have sent a password reset link.';

    if (!user || !user.isActive) {
      return { message: genericMessage };
    }

    const resetToken = await this.jwtService.signAsync(
      {
        sub: user.id,
        email: user.email,
        purpose: 'password-reset',
        fp: user.passwordHash.slice(-10),
      },
      { expiresIn: 900 },
    );

    if (this.configService.get<string>('NODE_ENV') !== 'production') {
      const clientOrigin =
        this.configService.get<string>('CLIENT_URL')?.split(',')[0]?.trim() ||
        'http://localhost:3000';
      console.info(
        `[Password Reset] ${user.email}: ${clientOrigin}/reset-password?token=${encodeURIComponent(resetToken)}`,
      );
    }

    return {
      message: genericMessage,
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
      data: { passwordHash },
    });

    return {
      message: 'Password reset successfully. You can now sign in.',
    };
  }

  private async createToken(userId: number, email: string) {
    const accessToken = await this.jwtService.signAsync(
      { sub: userId, email },
      {
        expiresIn: Number(this.configService.get('JWT_EXPIRES_IN') ?? 86400),
      },
    );

    return {
      accessToken,
      tokenType: 'Bearer',
    };
  }
}
