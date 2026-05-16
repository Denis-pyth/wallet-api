import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { WalletModule } from './wallet/wallet.module';
import { TransfersModule } from './transfers/transfers.module';

@Module({
  imports: [
    
    ConfigModule.forRoot({ isGlobal: true }),


    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get('DB_HOST'),
        port: config.get<number>('DB_PORT'),
        username: config.get('DB_USERNAME'),
        password: config.get('DB_PASSWORD'),
        database: config.get('DB_NAME'),
        autoLoadEntities: true,  
        synchronize: true,  
        retryAttempts: 3,
        retryDelay: 3000,     
      }),
    }),

    AuthModule,
    WalletModule,
    TransfersModule,
  ],
})
export class AppModule {}