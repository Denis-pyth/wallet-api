 import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Wallet } from './entities/wallet.entity';
import { Transaction, TransactionType, TransactionStatus } from './entities/transaction.entity';
import { User } from '../auth/entities/user.entity';
import { FundWalletDto } from './DTO/fund-wallet.dto';
import { RedisService } from '../auth/redis.service';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class WalletService {
  constructor(
    @InjectRepository(Wallet)
    private walletRepository: Repository<Wallet>,
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    private dataSource: DataSource,     
    private redisService: RedisService,
  ) {}

  async createWallet(user: User) {
    const wallet = this.walletRepository.create({ user });
    return this.walletRepository.save(wallet);
  }

  async getWallet(userId: string) {
    const wallet = await this.walletRepository.findOne({
      where: { user: { id: userId } },
    });
    if (!wallet) throw new NotFoundException('Wallet not found');
    return wallet;
  }

  async getBalance(userId: string) {
    // check Redis cache first
    const cached = await this.redisService.get(`balance:${userId}`);
    if (cached) {
      return { balance: parseFloat(cached), currency: 'NGN', source: 'cache' };
    }

    const wallet = await this.getWallet(userId);

    // store in Redis for 60 seconds
    await this.redisService.set(`balance:${userId}`, wallet.balance.toString(), 60);

    return { balance: parseFloat(wallet.balance.toString()), currency: wallet.currency };
  }

  async fundWallet(userId: string, dto: FundWalletDto) {
    // DataSource.transaction() runs everything inside atomically
    // if anything throws, the entire block rolls back
    return this.dataSource.transaction(async (manager) => {
      const wallet = await manager.findOne(Wallet, {
        where: { user: { id: userId } },
      });
      if (!wallet) throw new NotFoundException('Wallet not found');

      // update balance
      wallet.balance = parseFloat(wallet.balance.toString()) + dto.amount;
      await manager.save(wallet);

      // write ledger entry
      const transaction = manager.create(Transaction, {
        reference: uuidv4(),
        amount: dto.amount,
        type: TransactionType.CREDIT,
        status: TransactionStatus.SUCCESS,
        description: dto.description || 'Wallet funding',
        wallet,
        walletId: wallet.id,
      });
      await manager.save(transaction);

      // invalidate balance cache
      await this.redisService.del(`balance:${userId}`);

      return {
        message: 'Wallet funded successfully',
        balance: wallet.balance,
        reference: transaction.reference,
      };
    });
  }

  async getTransactions(userId: string, page: number = 1, limit: number = 10) {
    const wallet = await this.getWallet(userId);

    const [transactions, total] = await this.transactionRepository.findAndCount({
      where: { walletId: wallet.id },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data: transactions,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}