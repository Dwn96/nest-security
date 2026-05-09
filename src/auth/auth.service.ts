import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { MailService } from '../mail/mail.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { authenticator } from 'otplib';
import { toFileStream } from 'qrcode';
import type { Response } from 'express';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private mailService: MailService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async register(registerDto: RegisterDto) {
    const passwordHash = await argon2.hash(registerDto.password);
    const user = await this.usersService.create({
      email: registerDto.email,
      password: registerDto.password,
      passwordHash,
    });

    const token = this.jwtService.sign(
      { sub: user.id },
      {
        secret: this.configService.get('JWT_ACCESS_SECRET'),
        expiresIn: '1h',
      },
    );

    await this.mailService.sendUserConfirmation(user.email, token);

    return {
      message: 'Registration successful. Please check your email to verify your account.',
      emailConfirmToken: token
    };
  }

  async validateUser(loginDto: LoginDto) {
    const user = await this.usersService.findByEmail(loginDto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await argon2.verify(user.passwordHash, loginDto.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isEmailVerified) {
      throw new UnauthorizedException('Email not verified');
    }

    return user;
  }

  async login(user: any) {
    const payload = { email: user.email, sub: user.id };
    
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.get('JWT_ACCESS_SECRET'),
        expiresIn: this.configService.get('JWT_ACCESS_EXPIRATION_TIME'),
      }),
      this.jwtService.signAsync(payload, {
        secret: this.configService.get('JWT_REFRESH_SECRET'),
        expiresIn: this.configService.get('JWT_REFRESH_EXPIRATION_TIME'),
      }),
    ]);

    const hashedRefreshToken = await argon2.hash(refreshToken);
    await this.usersService.updateRefreshToken(user.id, hashedRefreshToken);

    return {
      accessToken,
      refreshToken,
    };
  }

  async generateTempToken(user: any) {
    const payload = { email: user.email, sub: user.id, isTemp: true };
    return this.jwtService.signAsync(payload, {
      secret: this.configService.get('JWT_ACCESS_SECRET'),
      expiresIn: '5m', // 5 minutes to complete 2FA
    });
  }

  async logout(userId: string) {
    await this.usersService.updateRefreshToken(userId, null);
  }

  async refreshTokens(userId: string, refreshToken: string) {
    const user = await this.usersService.findById(userId);
    if (!user || !user.hashedRefreshToken) {
      throw new UnauthorizedException('Access Denied');
    }

    const refreshTokenMatches = await argon2.verify(user.hashedRefreshToken, refreshToken);
    if (!refreshTokenMatches) {
      throw new UnauthorizedException('Access Denied');
    }

    const tokens = await this.login(user);
    return tokens;
  }

  async confirmEmail(token: string) {
    try {
      const payload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get('JWT_ACCESS_SECRET'),
      });
      await this.usersService.verifyEmail(payload.sub);
    } catch (error) {
      throw new BadRequestException('Invalid or expired confirmation token');
    }
  }

  async forgotPassword(forgotPasswordDto: ForgotPasswordDto) {
    const user = await this.usersService.findByEmail(forgotPasswordDto.email);
    if (!user) {
      // Return success even if user not found to prevent email enumeration
      return { message: 'If that email is registered, a password reset link has been sent.' };
    }

    const payload = { sub: user.id, email: user.email };
    const resetToken = this.jwtService.sign(payload, {
      secret: this.configService.get('JWT_ACCESS_SECRET') + user.passwordHash, // Tie token to current password
      expiresIn: '15m',
    });

    await this.mailService.sendPasswordReset(user.email, resetToken);
    return { message: 'If that email is registered, a password reset link has been sent.' };
  }

  async resetPassword(resetPasswordDto: ResetPasswordDto) {
    try {
      // Decode without verifying first to get the user ID
      const decoded = this.jwtService.decode(resetPasswordDto.token) as any;
      if (!decoded || !decoded.sub) {
        throw new BadRequestException('Invalid token');
      }

      const user = await this.usersService.findById(decoded.sub);
      
      // Now verify with the secret tied to the user's current password
      await this.jwtService.verifyAsync(resetPasswordDto.token, {
        secret: this.configService.get('JWT_ACCESS_SECRET') + user.passwordHash,
      });

      const newPasswordHash = await argon2.hash(resetPasswordDto.password);
      await this.usersService.updatePassword(user.id, newPasswordHash);

      return { message: 'Password has been reset successfully' };
    } catch (error) {
      throw new BadRequestException('Invalid or expired reset token');
    }
  }

  async generateTwoFactorAuthenticationSecret(user: any) {
    const secret = authenticator.generateSecret();

    const otpauthUrl = authenticator.keyuri(
      user.email,
      this.configService.get('TWO_FACTOR_AUTHENTICATION_APP_NAME') || 'AuthMicroservice',
      secret,
    );

    await this.usersService.setTwoFactorAuthenticationSecret(secret, user.id);

    return {
      secret,
      otpauthUrl,
    };
  }

  async pipeQrCodeStream(stream: Response, otpauthUrl: string) {
    return toFileStream(stream, otpauthUrl);
  }

  isTwoFactorAuthenticationCodeValid(twoFactorAuthenticationCode: string, user: any) {
    return authenticator.verify({
      token: twoFactorAuthenticationCode,
      secret: user.twoFactorAuthenticationSecret,
    });
  }
}
