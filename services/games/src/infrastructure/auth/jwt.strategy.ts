import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, ExtractJwt } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import * as jwksRsa from 'jwks-rsa';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    const keycloakUrl = configService.get<string>(
      'KEYCLOAK_URL',
      'http://keycloak:8080',
    );
    const realm = configService.get<string>('KEYCLOAK_REALM', 'crash-game');

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKeyProvider: jwksRsa.passportJwtSecret({
        cache: true,
        rateLimit: true,
        jwksRequestsPerMinute: 5,
        jwksUri: `${keycloakUrl}/realms/${realm}/protocol/openid-connect/certs`,
      }),
      algorithms: ['RS256'],
    });
  }

  validate(payload: Record<string, unknown>): {
    id: string;
    name: string;
    email: string;
  } {
    return {
      id: payload.sub as string,
      name: (payload.preferred_username as string) || (payload.name as string) || 'Anonymous',
      email: payload.email as string,
    };
  }
}
