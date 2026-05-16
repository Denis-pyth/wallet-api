import { IsNumber, IsPositive, IsString, IsOptional, IsEmail } from 'class-validator';

export class TransferDto {
  @IsEmail()
  recipientEmail: string;

  @IsNumber()
  @IsPositive()
  amount: number;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  idempotencyKey: string;
}