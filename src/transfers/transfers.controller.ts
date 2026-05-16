 import { Controller, Post, Body, UseGuards, Req } from '@nestjs/common';
import { TransfersService } from './transfers.service';
import { TransferDto } from './dto/transfer.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('transfers')
@UseGuards(JwtAuthGuard)
export class TransfersController {
  constructor(private readonly transfersService: TransfersService) {}

  @Post()
  transfer(@Req() req: any, @Body() dto: TransferDto) {
    return this.transfersService.transfer(req.user.id, dto);
  }
}