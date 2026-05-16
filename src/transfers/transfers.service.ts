 import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Wallet } from '../wallet/entities/wallet.entity';
import { Transaction, TransactionType, TransactionStatus } from '../wallet/entities/transaction.entity';
import { User } from '../auth/entities/user.entity';
import { TransferDto } from './dto/transfer.dto';
import { RedisService } from '../auth/redis.service';

@Injectable()
export class TransfersService {
  constructor(
    @InjectRepository(Wallet)
    private walletRepository: Repository<Wallet>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    private dataSource: DataSource,
    private redisService: RedisService,
  ) {}

  async transfer(senderId: string, dto: TransferDto) {
    // 1. check idempotency — has this exact request been processed before?
    const idempotencyRecord = await this.redisService.get(
      `idempotency:${dto.idempotencyKey}`,
    );
    if (idempotencyRecord) {
      // request already processed, return cached result
      return JSON.parse(idempotencyRecord);
    }

    // 2. find recipient by email
    const recipient = await this.userRepository.findOne({
      where: { email: dto.recipientEmail },
      relations: ['wallet'],
    });
    if (!recipient) throw new NotFoundException('Recipient not found');
    if (!recipient.wallet) throw new NotFoundException('Recipient wallet not found');

    // 3. prevent self transfer
    if (recipient.id === senderId) {
      throw new BadRequestException('Cannot transfer to yourself');
    }

    // 4. run everything atomically
    const result = await this.dataSource.transaction(async (manager) => {
           const senderWallet = await manager
        .getRepository(Wallet)
        .createQueryBuilder('wallet')
        .setLock('pessimistic_write')  // row-level lock
        .where('wallet.userId = :id', { id: senderId })
        .getOne();

      if (!senderWallet) throw new NotFoundException('Sender wallet not found');

      const senderBalance = parseFloat(senderWallet.balance.toString());

      // 5. check sufficient funds
      if (senderBalance < dto.amount) {
        throw new BadRequestException(
          `Insufficient funds. Balance: ${senderBalance}, Required: ${dto.amount}`,
        );
      }

      const recipientWallet = await manager
        .getRepository(Wallet)
        .createQueryBuilder('wallet')
        .setLock('pessimistic_write')
        .where('wallet.userId = :id', { id: recipient.id })
        .getOne();

      // 6. debit sender
      senderWallet.balance = senderBalance - dto.amount;
      await manager.save(senderWallet);

      // 7. credit recipient
      recipientWallet.balance =
        parseFloat(recipientWallet.balance.toString()) + dto.amount;
      await manager.save(recipientWallet);

      // 8. write debit ledger entry for sender
      const debitEntry = manager.create(Transaction, {
        reference: `${dto.idempotencyKey}-debit`,
        amount: dto.amount,
        type: TransactionType.DEBIT,
        status: TransactionStatus.SUCCESS,
        description: dto.description || `Transfer to ${dto.recipientEmail}`,
        wallet: senderWallet,
        walletId: senderWallet.id,
      });
      await manager.save(debitEntry);

      // 9. write credit ledger entry for recipient
      const creditEntry = manager.create(Transaction, {
        reference: `${dto.idempotencyKey}-credit`,
        amount: dto.amount,
        type: TransactionType.CREDIT,
        status: TransactionStatus.SUCCESS,
        description: dto.description || `Transfer from ${senderId}`,
        wallet: recipientWallet,
        walletId: recipientWallet.id,
      });
      await manager.save(creditEntry);

      return {
        message: 'Transfer successful',
        amount: dto.amount,
        recipient: dto.recipientEmail,
        reference: dto.idempotencyKey,
        newBalance: senderWallet.balance,
      };
    });

    // 10. invalidate both users' balance cache
    await this.redisService.del(`balance:${senderId}`);
    await this.redisService.del(`balance:${recipient.id}`);

    // 11. store result in Redis for idempotency (24 hours)
    await this.redisService.set(
      `idempotency:${dto.idempotencyKey}`,
      JSON.stringify(result),
      60 * 60 * 24,
    );

    return result;
  }
}