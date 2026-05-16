 import { Controller, Get, Post, Body, UseGuards, Req, Query } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { FundWalletDto } from './DTO/fund-wallet.dto';

@Controller('wallet')
@UseGuards(JwtAuthGuard)  // all routes in this controller require auth
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get('balance')
  getBalance(@Req() req: any) {
    return this.walletService.getBalance(req.user.id);
  }

  @Post('fund')
  fundWallet(@Req() req: any, @Body() dto: FundWalletDto) {
    return this.walletService.fundWallet(req.user.id, dto);
  }

  @Get('transactions')
  getTransactions(
    @Req() req: any,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
  ) {
    return this.walletService.getTransactions(
      req.user.id,
      parseInt(page),
      parseInt(limit),
    );
  }
}