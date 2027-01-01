import { Module } from '@nestjs/common';
import { BookingsController } from './bookings/bookings.controller.js';
import { BookingsService } from './bookings/bookings.service.js';
import { StaffGuard } from './bookings/staff.guard.js';

@Module({ controllers: [BookingsController], providers: [BookingsService, StaffGuard] })
export class AppModule {}
