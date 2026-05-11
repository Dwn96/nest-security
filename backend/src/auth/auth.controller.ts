import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query, Req, Res, UseGuards, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { TwoFactorAuthenticationCodeDto } from './dto/two-factor.dto';
import type { Request, Response } from 'express';
import { AuthGuard } from '@nestjs/passport';
import { ThrottlerGuard } from '@nestjs/throttler';
import { UsersService } from '../users/users.service';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {}

  @UseGuards(ThrottlerGuard)
  @Post('register')
  @ApiOperation({ summary: 'Register a new user' })
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @UseGuards(ThrottlerGuard)
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login user and get access/refresh tokens' })
  async login(@Body() loginDto: LoginDto, @Res({ passthrough: true }) response: Response) {
    const user = await this.authService.validateUser(loginDto);
    
    if (user.isTwoFactorAuthenticationEnabled) {
      // Create a temporary token for 2FA validation
      const tempToken = await this.authService.generateTempToken(user);
      return { requires2fa: true, tempToken };
    }

    const { accessToken, refreshToken } = await this.authService.login(user);

    response.cookie('Refresh', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return { accessToken };
  }

  @UseGuards(AuthGuard('jwt'))
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout user and clear tokens' })
  async logout(@Req() request: any, @Res({ passthrough: true }) response: Response) {
    await this.authService.logout(request.user.userId);
    response.clearCookie('Refresh');
    return { message: 'Logged out successfully' };
  }

  @UseGuards(AuthGuard('jwt-refresh'))
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token using refresh cookie' })
  async refreshTokens(@Req() request: any, @Res({ passthrough: true }) response: Response) {
    const userId = request.user.sub;
    const refreshToken = request.user.refreshToken;

    const { accessToken, refreshToken: newRefreshToken } = await this.authService.refreshTokens(
      userId,
      refreshToken,
    );

    response.cookie('Refresh', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return { accessToken };
  }

  @Get('confirm')
  @ApiOperation({ summary: 'Confirm user email with token' })
  async confirmEmail(@Query('token') token: string) {
    await this.authService.confirmEmail(token);
    return { message: 'Email confirmed. You can now log in.' };
  }

  @UseGuards(ThrottlerGuard)
  @Post('forgot-password')
  @ApiOperation({ summary: 'Request password reset email' })
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    return this.authService.forgotPassword(forgotPasswordDto);
  }

  @UseGuards(ThrottlerGuard)
  @Post('reset-password')
  @ApiOperation({ summary: 'Reset password using token' })
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    return this.authService.resetPassword(resetPasswordDto);
  }

  @UseGuards(AuthGuard('jwt'))
  @Post('2fa/generate')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Generate 2FA secret and QR code' })
  async generateTwoFactorAuthentication(@Res() response: Response, @Req() request: any) {
    const user = await this.usersService.findById(request.user.userId);
    const { otpauthUrl } = await this.authService.generateTwoFactorAuthenticationSecret(user);
    
    return this.authService.pipeQrCodeStream(response, otpauthUrl);
  }

  @UseGuards(AuthGuard('jwt'))
  @Post('2fa/turn-on')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Turn on 2FA for the account' })
  async turnOnTwoFactorAuthentication(
    @Req() request: any,
    @Body() { twoFactorAuthenticationCode }: TwoFactorAuthenticationCodeDto,
  ) {
    const user = await this.usersService.findById(request.user.userId);
    const isCodeValid = this.authService.isTwoFactorAuthenticationCodeValid(
      twoFactorAuthenticationCode,
      user,
    );

    if (!isCodeValid) {
      throw new UnauthorizedException('Wrong authentication code');
    }

    await this.usersService.turnOnTwoFactorAuthentication(request.user.userId);
    return { message: '2FA has been successfully enabled' };
  }

  @UseGuards(ThrottlerGuard, AuthGuard('jwt'))
  @Post('2fa/authenticate')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Authenticate using 2FA code during login' })
  async authenticate(
    @Req() request: any,
    @Body() { twoFactorAuthenticationCode }: TwoFactorAuthenticationCodeDto,
    @Res({ passthrough: true }) response: Response
  ) {
    const user = await this.usersService.findById(request.user.userId);
    const isCodeValid = this.authService.isTwoFactorAuthenticationCodeValid(
      twoFactorAuthenticationCode,
      user,
    );

    if (!isCodeValid) {
      throw new UnauthorizedException('Wrong authentication code');
    }

    // Since they passed 2FA, generate full tokens again if needed, 
    // or we assume they already got them from standard login and this is just verification.
    // Standard approach: Initial login returns a temporary token or partial auth. 
    // Let's return fully authorized tokens here and modify login to return a specific "requires2fa" flag if 2FA is enabled.
    
    const { accessToken, refreshToken } = await this.authService.login(user);
    response.cookie('Refresh', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return { accessToken };
  }
}
