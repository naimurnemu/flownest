import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { html, Mailer } from '@nestjs/mail';
import { PrismaService } from '../prisma/prisma.service.js';

export interface WelcomeAccountEmailParams {
  to: string;
  fullName: string;
  roleName: string;
  temporaryPassword: string;
  loginUrl: string;
  resetPasswordUrl: string;
}

export interface PasswordResetEmailParams {
  to: string;
  fullName?: string;
  resetPasswordUrl: string;
}

@Injectable()
export class AppMailService {
  private readonly logger = new Logger(AppMailService.name);

  constructor(
    private readonly mailer: Mailer,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async sendWelcomeAccountEmail(
    params: WelcomeAccountEmailParams,
  ): Promise<boolean> {
    const normalizedEmail = params.to.trim().toLowerCase();
    const existingUser = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, email: true, fullName: true, isActive: true },
    });

    if (!existingUser) {
      this.logger.warn(
        `Skipped welcome email: no registered account found for ${normalizedEmail}`,
      );
      return false;
    }

    const roleLabel =
      params.roleName.charAt(0).toUpperCase() + params.roleName.slice(1);

    if (
      this.configService.get<string>('NODE_ENV') !== 'production' &&
      !this.configService.get<string>('SMTP_URL')?.trim()
    ) {
      this.logger.log(
        `[Welcome Credentials] ${existingUser.email} (${roleLabel}) | Temp Password: ${params.temporaryPassword} | Reset Link: ${params.resetPasswordUrl}`,
      );
    }

    try {
      const result = await this.mailer.send({
        to: { name: existingUser.fullName, address: existingUser.email },
        subject: `Welcome to FlowNest — Your ${roleLabel} Account Credentials`,
        html: html`
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px 24px; color: #18181b; line-height: 1.6;">
            <h2 style="margin: 0 0 12px; font-size: 22px; color: #111827;">Welcome to FlowNest, ${existingUser.fullName}!</h2>
            <p style="margin: 0 0 20px; color: #52525b;">
              An administrator has created your FlowNest workspace account with the <strong>${roleLabel}</strong> role.
            </p>
            <div style="background: #f4f4f5; border-radius: 12px; padding: 18px 20px; margin-bottom: 24px;">
              <p style="margin: 0 0 8px; font-size: 13px; color: #71717a; text-transform: uppercase; letter-spacing: 0.05em;">Your Sign-In Details</p>
              <p style="margin: 0 0 6px;"><strong>Email:</strong> ${existingUser.email}</p>
              <p style="margin: 0;"><strong>Temporary Password:</strong> <code style="background: #e4e4e7; padding: 2px 6px; border-radius: 6px;">${params.temporaryPassword}</code></p>
            </div>
            <p style="margin: 0 0 20px; color: #52525b;">
              You can sign in immediately using your temporary password, or set your own personal password right now using the link below:
            </p>
            <p style="margin: 0 0 24px;">
              <a href="${params.resetPasswordUrl}" style="display: inline-block; background: #6d28d9; color: #ffffff; text-decoration: none; font-weight: 600; padding: 11px 20px; border-radius: 999px; margin-right: 12px;">
                Set Your New Password
              </a>
              <a href="${params.loginUrl}" style="display: inline-block; border: 1px solid #d4d4d8; color: #18181b; text-decoration: none; font-weight: 600; padding: 10px 18px; border-radius: 999px;">
                Sign In to Workspace
              </a>
            </p>
            <p style="margin: 0; font-size: 12px; color: #71717a;">
              For security, we recommend resetting your temporary password after your first sign-in.
            </p>
          </div>
        `,
      });
      return result.accepted.length > 0;
    } catch (error) {
      this.logger.warn(
        `Failed to dispatch welcome email to ${existingUser.email}: ${error instanceof Error ? error.message : String(error)}`,
      );
      return false;
    }
  }

  /**
   * Verifies that the recipient email belongs to an active registered account
   * before dispatching the password reset email. Throws if the email is not found
   * or if mail delivery fails so the API returns `success: false`.
   */
  async sendPasswordResetEmail(
    params: PasswordResetEmailParams,
  ): Promise<{ emailSent: true }> {
    const normalizedEmail = params.to.trim().toLowerCase();

    const existingUser = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: {
        id: true,
        email: true,
        fullName: true,
        isActive: true,
      },
    });

    if (!existingUser) {
      throw new NotFoundException(
        'No registered account found with this email address',
      );
    }

    if (!existingUser.isActive) {
      throw new BadRequestException(
        'This account is inactive and cannot reset its password',
      );
    }

    if (
      this.configService.get<string>('NODE_ENV') !== 'production' &&
      !this.configService.get<string>('SMTP_URL')?.trim()
    ) {
      this.logger.log(
        `[Password Reset] ${existingUser.email}: ${params.resetPasswordUrl}`,
      );
    }

    try {
      const result = await this.mailer.send({
        to: { name: existingUser.fullName, address: existingUser.email },
        subject: 'Reset Your FlowNest Password',
        html: html`
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px 24px; color: #18181b; line-height: 1.6;">
            <h2 style="margin: 0 0 12px; font-size: 22px; color: #111827;">Password Reset Request</h2>
            <p style="margin: 0 0 20px; color: #52525b;">
              Hi ${existingUser.fullName}, use the secure button below to choose a new password for your FlowNest account.
            </p>
            <p style="margin: 0 0 24px;">
              <a href="${params.resetPasswordUrl}" style="display: inline-block; background: #6d28d9; color: #ffffff; text-decoration: none; font-weight: 600; padding: 11px 20px; border-radius: 999px;">
                Reset Password
              </a>
            </p>
            <p style="margin: 0; font-size: 12px; color: #71717a;">
              If you did not expect this email, you can safely ignore it—your current password will remain unchanged.
            </p>
          </div>
        `,
      });

      if (!result.accepted || result.accepted.length === 0) {
        throw new Error('Mail server rejected recipient address');
      }

      return { emailSent: true };
    } catch (error) {
      this.logger.error(
        `Failed to dispatch password reset email to ${existingUser.email}: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw new ServiceUnavailableException(
        'Failed to send password reset email. Please try again later.',
      );
    }
  }
}
