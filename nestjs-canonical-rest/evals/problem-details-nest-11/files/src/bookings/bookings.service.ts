import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { CreateBookingDto, UpdateBookingDto } from './booking.dto.js';

export interface Booking extends CreateBookingDto {
  id: number;
}

@Injectable()
export class BookingsService {
  private readonly bookings: Booking[] = [];

  create(dto: CreateBookingDto): Booking {
    this.assertFree(dto.room, dto.startsAt);
    const booking = { id: this.bookings.length + 1, ...dto };
    this.bookings.push(booking);
    return booking;
  }

  findOne(id: number): Booking {
    const booking = this.bookings.find((b) => b.id === id);
    if (!booking) {
      throw new NotFoundException(`Booking ${id} not found`);
    }
    return booking;
  }

  update(id: number, dto: UpdateBookingDto): Booking {
    const booking = this.findOne(id);
    const room = dto.room ?? booking.room;
    const startsAt = dto.startsAt ?? booking.startsAt;
    this.assertFree(room, startsAt, id);
    return Object.assign(booking, { room, startsAt });
  }

  /** Occupancy comes from the door system, which isn't connected on developer machines. */
  occupancy(): number {
    throw new Error('connect ECONNREFUSED doors.internal:5432 (user=doors password=s3cret)');
  }

  private assertFree(room: string, startsAt: string, except?: number) {
    if (this.bookings.some((b) => b.room === room && b.startsAt === startsAt && b.id !== except)) {
      throw new ConflictException('The room is already booked at that time');
    }
  }
}
