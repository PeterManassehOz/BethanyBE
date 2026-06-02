import { Body, Controller, Post, Res, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { Response } from 'express';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}


  @Post('register')
  register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

@Post('login')
async login(
  @Body() loginDto: LoginDto,
  @Res({ passthrough: true })
  response: Response,
) {
  const result =
    await this.authService.login(
      loginDto,
    );

  response.cookie(
    'bethany-auth',
    result.accessToken,
    {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge:
        7 *
        24 *
        60 *
        60 *
        1000,
    },
  );

  return result;
}

@Post('logout')
logout(
  @Res({ passthrough: true })
  response: Response,
) {
  response.clearCookie(
    'bethany-auth',
  );

  return {
    message:
      'Logged out successfully',
  };
}

  @Post('forgot-password')
  forgotPassword(
    @Body() forgotPasswordDto: ForgotPasswordDto,
  ) {
    return this.authService.forgotPassword(
      forgotPasswordDto,
    );
  }

  @Post('reset-password')
  resetPassword(
    @Body() resetPasswordDto: ResetPasswordDto,
  ) {
    return this.authService.resetPassword(
      resetPasswordDto,
    );
  }
}