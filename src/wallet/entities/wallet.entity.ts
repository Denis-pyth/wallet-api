import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, OneToOne, JoinColumn, OneToMany
} from 'typeorm';
import { User } from '../../auth/entities/user.entity';
import { Transaction } from './transaction.entity';

@Entity('wallets')
export class Wallet {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  balance: number;

  @Column({ default: 'NGN' })
  currency: string;

  @OneToOne(() => User, user => user.wallet)
  @JoinColumn()  // this side owns the foreign key
  user: User;

  @OneToMany(() => Transaction, tx => tx.wallet)
  transactions: Transaction[];

  @CreateDateColumn()
  createdAt: Date;
}