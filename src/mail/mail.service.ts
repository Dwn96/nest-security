import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MailService {
  private transporter: nodemailer.Transporter;
  private readonly logger = new Logger(MailService.name);

  constructor(private configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('EMAIL_HOST'),
      port: this.configService.get<number>('EMAIL_PORT'),
      auth: {
        user: this.configService.get<string>('EMAIL_USER'),
        pass: this.configService.get<string>('EMAIL_PASSWORD'),
      },
    });
  }

  async sendUserConfirmation(email: string, token: string) {
    const url = `${this.configService.get('FRONTEND_URL')}/auth/confirm?token=${token}`;

    try {
      const info = await this.transporter.sendMail({
        from: '"Auth Microservice" <noreply@example.com>',
        to: email,
        subject: 'Welcome! Confirm your Email',
        text: `Welcome to the application! Please confirm your email by clicking here: ${url}`,
        html: `<p>Welcome to the application!</p>
               <p>Please confirm your email by clicking here: <a href="${url}">Confirm</a></p>`,
      });
      this.logger.log(`Confirmation email sent: ${nodemailer.getTestMessageUrl(info) || info.messageId}`);
    } catch (error) {
      this.logger.error('Error sending confirmation email', error);
    }
  }

  async sendPasswordReset(email: string, token: string) {
    const url = `${this.configService.get('FRONTEND_URL')}/auth/reset-password?token=${token}`;

    try {
      const info = await this.transporter.sendMail({
        from: '"Auth Microservice" <noreply@example.com>',
        to: email,
        subject: 'Reset your Password',
        text: `You requested a password reset. Click here to reset it: ${url}`,
        html: `<p>You requested a password reset.</p>
               <p>Click here to reset it: <a href="${url}">Reset Password</a></p>`,
      });
      this.logger.log(`Password reset email sent: ${nodemailer.getTestMessageUrl(info) || info.messageId}`);
    } catch (error) {
      this.logger.error('Error sending password reset email', error);
    }
  }
}
