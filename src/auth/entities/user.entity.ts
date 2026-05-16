import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, OneToOne
} from 'typeorm';
import { Wallet } from '../../wallet/entities/wallet.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  password: string;  // will be hashed

  @Column()
  fullName: string;

  @CreateDateColumn()
  createdAt: Date;

  @OneToOne(() => Wallet, wallet => wallet.user)
  wallet: Wallet;
}