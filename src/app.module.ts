import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { DatabaseService } from './database/database.service';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { AirportsModule } from './airports/airports.module';
import { AirlinesModule } from './airlines/airlines.module';
import { FlightsService } from './flights/flights.service';
import { FlightsController } from './flights/flights.controller';
import { FlightsModule } from './flights/flights.module';
import { SeatsModule } from './seats/seats.module';
import { BookingsModule } from './bookings/bookings.module';
import { PassengersModule } from './passengers/passengers.module';

@Module({
  imports: [
   ConfigModule.forRoot({
    isGlobal: true,
    envFilePath: '.env',
   }),
   DatabaseModule,
   AuthModule,
   UsersModule,
   AirportsModule,
   AirlinesModule,
   FlightsModule,
   SeatsModule,
   BookingsModule,
   PassengersModule,
  ],
  controllers: [AppController, FlightsController],
  providers: [AppService, DatabaseService, FlightsService],
})
export class AppModule {}
