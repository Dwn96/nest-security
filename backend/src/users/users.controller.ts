import { Controller, Get, Patch, Body, UseGuards, Req } from '@nestjs/common';
import { UsersService } from './users.service';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @UseGuards(AuthGuard('jwt'))
  @Get('profile')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user profile' })
  async getProfile(@Req() req: any) {
    const user = await this.usersService.findById(req.user.userId);
    // Exclude sensitive information
    const { passwordHash, hashedRefreshToken, twoFactorAuthenticationSecret, ...result } = user;
    return result;
  }

  @UseGuards(AuthGuard('jwt'))
  @Patch('profile')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update user profile' })
  async updateProfile(
    @Req() req: any,
    @Body() updateData: { firstName?: string; lastName?: string }
  ) {
    const user = await this.usersService.updateProfile(req.user.userId, updateData);
    const { passwordHash, hashedRefreshToken, twoFactorAuthenticationSecret, ...result } = user;
    return result;
  }
}
