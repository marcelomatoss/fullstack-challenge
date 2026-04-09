import {
  Controller,
  Get,
  Post,
  Req,
  UseGuards,
  ConflictException,
  NotFoundException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { WalletService } from '../../application/services/wallet.service';
import { WalletResponseDto } from '../../application/dtos/wallet-response.dto';
import { JwtAuthGuard } from '../../infrastructure/auth/jwt-auth.guard';
import { WalletAlreadyExistsError } from '../../domain/errors/wallet-already-exists.error';
import { WalletNotFoundError } from '../../domain/errors/wallet-not-found.error';
import { HealthCheckResponseDto } from '../dtos/health-check-response.dto';

@ApiTags('wallets')
@Controller()
export class WalletsController {
  constructor(private readonly walletService: WalletService) {}

  @Get('health')
  @ApiOperation({ summary: 'Health check' })
  @ApiResponse({ status: 200, type: HealthCheckResponseDto })
  health(): HealthCheckResponseDto {
    return { status: 'ok', service: 'wallets' };
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create wallet for authenticated player' })
  @ApiResponse({ status: 201, type: WalletResponseDto })
  @ApiResponse({ status: 409, description: 'Wallet already exists' })
  async createWallet(@Req() req: any): Promise<WalletResponseDto> {
    try {
      return await this.walletService.createWallet(req.user.sub);
    } catch (error) {
      if (error instanceof WalletAlreadyExistsError) {
        throw new ConflictException(error.message);
      }
      throw error;
    }
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get wallet for authenticated player' })
  @ApiResponse({ status: 200, type: WalletResponseDto })
  @ApiResponse({ status: 404, description: 'Wallet not found' })
  async getMyWallet(@Req() req: any): Promise<WalletResponseDto> {
    try {
      return await this.walletService.getWallet(req.user.sub);
    } catch (error) {
      if (error instanceof WalletNotFoundError) {
        throw new NotFoundException(error.message);
      }
      throw error;
    }
  }
}
