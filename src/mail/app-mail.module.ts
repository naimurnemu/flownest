import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LogMailTransport, MailModule, SmtpTransport } from '@nestjs/mail';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AppMailService } from './app-mail.service.js';

@Global()
@Module({
  imports: [
    PrismaModule,
    MailModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const smtpUrl = config.get<string>('SMTP_URL')?.trim();
        const from =
          config.get<string>('MAIL_FROM')?.trim() ||
          'FlowNest <noreply@flownest.local>';

        return {
          transport: smtpUrl
            ? new SmtpTransport({ url: smtpUrl, pool: true })
            : new LogMailTransport(),
          from,
          retry: smtpUrl ? 2 : false,
        };
      },
    }),
  ],
  providers: [AppMailService],
  exports: [AppMailService],
})
export class AppMailModule {}
