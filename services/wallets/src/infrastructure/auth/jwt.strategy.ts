import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, ExtractJwt } from 'passport-jwt';
import * as jwksRsa from 'jwks-rsa';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    const keycloakUrl =
      configService.get<string>('KEYCLOAK_URL') || 'http://keycloak:8080';
    const realm =
      configService.get<string>('KEYCLOAK_REALM') || 'crash-game';

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKeyProvider: jwksRsa.passportJwtSecret({
        cache: true,
        rateLimit: true,
        jwksRequestsPerMinute: 10,
        jwksUri: `${keycloakUrl}/realms/${realm}/protocol/openid-connect/certs`,
      }),
      // Nao valida issuer - token vem com localhost:8080 mas service acessa via keycloak:8080
      algorithms: ['RS256'],
    });
  }

  validate(payload: Record<string, unknown>): Record<string, unknown> {
    return {
      sub: payload.sub,
      preferred_username: payload.preferred_username,
      email: payload.email,
      realm_access: payload.realm_access,
    };
  }
}
