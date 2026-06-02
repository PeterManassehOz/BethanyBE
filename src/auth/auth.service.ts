import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import * as crypto from 'crypto';
import {
  ForgotPasswordDto,
} from './dto/forgot-password.dto';
import {
  ResetPasswordDto,
} from './dto/reset-password.dto';
import { BrevoService } from '../common/mail/brevo.service';
import { ConfigService } from '@nestjs/config';


@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly brevoService: BrevoService,
    private readonly configService: ConfigService,
  ) {}

  async forgotPassword(
  forgotPasswordDto: ForgotPasswordDto,
  ) {
    const user = await this.usersService.findByEmail(
      forgotPasswordDto.email,
    );

    if (!user) {
      throw new BadRequestException(
        'User with this email does not exist',
      );
    }

    // Generate raw reset token
    const resetToken = crypto
      .randomBytes(32)
      .toString('hex');

    // Hash token before saving to DB
    const hashedToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

    const resetExpires = new Date(
      Date.now() + 1000 * 60 * 30,
    );

    await this.usersService.updateUser(
      user._id.toString(),
      {
        resetPasswordToken: hashedToken,
        resetPasswordExpires: resetExpires,
      },
    );

    const frontendUrl =
      this.configService.get<string>(
        'FRONTEND_URL',
      );

    const resetLink = `${frontendUrl?.replace(
      /\/$/,
      '',
    )}/reset-password?token=${resetToken}`;

    await this.brevoService.sendEmail(
      user.email,
      'Password Reset Request',
      `
      <div style="min-height:100vh; background-color:#f3f4f6; display:flex; align-items:center; justify-content:center; padding:24px; font-family:Arial, sans-serif;">

        <div style="width:100%; max-width:520px; background-color:#ffffff; border-radius:16px; overflow:hidden; border:1px solid #e5e7eb; box-shadow:0 10px 15px rgba(0,0,0,0.1);">

          <!-- Header -->
          <div style="background-color:#2563eb; padding:20px; text-align:center;">
            <h1 style="color:#ffffff; font-size:20px; font-weight:700; margin:0;">
              Bethany School System
            </h1>

            <p style="color:#bfdbfe; font-size:13px; margin-top:6px;">
              Secure Password Reset
            </p>
          </div>

          <!-- Body -->
          <div style="padding:32px; text-align:center;">

            <div style="display:inline-block; background-color:#fef9c3; color:#92400e; padding:4px 12px; border-radius:9999px; font-size:11px; font-weight:600; margin-bottom:16px;">
              Security Notice
            </div>

            <h2 style="font-size:22px; font-weight:700; color:#1f2937; margin-bottom:12px;">
              Password Reset Request
            </h2>

            <p style="font-size:14px; color:#4b5563; line-height:1.6; margin-bottom:24px;">
              We received a request to reset your password.
              Click the button below to continue.
            </p>

            <!-- Button -->
            <a
              href="${resetLink}"
              style="display:inline-block; background-color:#dc2626; color:#ffffff; font-weight:600; padding:12px 24px; border-radius:8px; text-decoration:none;"
            >
              Reset Password
            </a>

            <!-- Copyable Link -->
            <div style="margin-top:16px;">
              <p style="font-size:12px; color:#6b7280; margin-bottom:6px;">
                If the button doesn’t work, copy this link:
              </p>

              <div style="font-size:12px; word-break:break-all; background:#f3f4f6; padding:10px; border-radius:8px; border:1px solid #e5e7eb; color:#2563eb;">
                ${resetLink}
              </div>
            </div>

            <!-- Divider -->
            <div style="margin:24px 0; border-top:1px solid #e5e7eb;"></div>

            <p style="font-size:12px; color:#6b7280;">
              This link expires in
              <span style="color:#dc2626; font-weight:600;">
                30 minutes
              </span>.
            </p>

          </div>

          <!-- Footer -->
          <div style="background-color:#f9fafb; padding:16px; text-align:center;">
            <p style="font-size:11px; color:#6b7280;">
              © ${new Date().getFullYear()} Bethany School System
            </p>
          </div>

        </div>
      </div>
      `,
    );

    return {
      message:
        'Password reset email sent successfully',
    };
  }


  async resetPassword(
    resetPasswordDto: ResetPasswordDto,
  ) {
    // Hash incoming token before DB lookup
    const hashedToken = crypto
      .createHash('sha256')
      .update(resetPasswordDto.token)
      .digest('hex');

    const user =
      await this.usersService.findByResetToken(
        hashedToken,
      );

    if (!user) {
      throw new BadRequestException(
        'Invalid or expired reset token',
      );
    }

    const hashedPassword = await bcrypt.hash(
      resetPasswordDto.newPassword,
      10,
    );

    await this.usersService.updateUser(
      user._id.toString(),
      {
        password: hashedPassword,

        // Remove reset token after use
        resetPasswordToken: undefined,
        resetPasswordExpires: undefined,
      },
    );

    return {
      message: 'Password reset successful',
    };
  }


  /*async register(registerDto: RegisterDto) {
    const existingUser = await this.usersService.findByEmail(
      registerDto.email,
    );

    if (existingUser) {
      throw new BadRequestException('Email already exists');
    }

    const hashedPassword = await bcrypt.hash(registerDto.password, 10);

    const user = await this.usersService.create({
      ...registerDto,
      password: hashedPassword,
    });

    return {
      message: 'User registered successfully',
      user,
    };
  }*/


    async register(
  registerDto: RegisterDto,
) {
  const existingUser =
    await this.usersService.findByEmail(
      registerDto.email,
    );

  if (existingUser) {
    throw new BadRequestException(
      'Email already exists',
    );
  }

  const hashedPassword =
    await bcrypt.hash(
      registerDto.password,
      10,
    );

  const user =
    await this.usersService.create({
      ...registerDto,
      password: hashedPassword,
    });

    const {
      password,
      resetPasswordToken,
      resetPasswordExpires,
      ...safeUser
    } = user.toObject();

    return {
      message:
        'User registered successfully',
      user: safeUser,
    };
  }



  /*async login(loginDto: LoginDto) {
    const user = await this.usersService.findByEmail(loginDto.email);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = {
      sub: user._id,
      email: user.email,
      role: user.role,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      user,
    };
  }*/

  async login(loginDto: LoginDto) {
  const user = await this.usersService.findByEmail(
    loginDto.email,
  );

  if (!user) {
    throw new UnauthorizedException(
      'Invalid credentials',
    );
  }

  const isPasswordValid =
    await bcrypt.compare(
      loginDto.password,
      user.password,
    );

  if (!isPasswordValid) {
    throw new UnauthorizedException(
      'Invalid credentials',
    );
  }

  const payload = {
    sub: user._id,
    email: user.email,
    role: user.role,
  };

  const accessToken =
    await this.jwtService.signAsync(
      payload,
    );

  const {
    password,
    resetPasswordToken,
    resetPasswordExpires,
    ...safeUser
  } = user.toObject();

    return {
      accessToken,
      user: safeUser,
    };
  }
}