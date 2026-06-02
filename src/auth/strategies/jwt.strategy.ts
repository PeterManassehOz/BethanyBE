import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class JwtStrategy extends PassportStrategy(
  Strategy,
) {
  constructor(
    configService: ConfigService,
  ) {
    super({
      jwtFromRequest: (req) =>
        req?.cookies?.[
          'bethany-auth'
        ],

      ignoreExpiration: false,

      secretOrKey:
        configService.get<string>(
          'JWT_SECRET',
        )!,
    });
  }

  async validate(
    payload: any,
  ) {
    return {
      userId:
        payload.sub,

      email:
        payload.email,

      role:
        payload.role,
    };
  }
}