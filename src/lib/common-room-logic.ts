import type { CampusBooking } from '@/lib/types';

export function createCampusBooking(params: {
  id?: string;
  title: string;
  subject_name: string;
  time_slot: string;
  host_name: string;
  host_id: string;
  room_code: string;
  capacity?: number;
}): CampusBooking {
  const cap = Math.min(4, Math.max(2, params.capacity ?? 4));
  return {
    id: params.id ?? `book-${crypto.randomUUID()}`,
    title: params.title.trim(),
    subject_name: params.subject_name,
    time_slot: params.time_slot.trim(),
    host_name: params.host_name,
    host_id: params.host_id,
    room_code: params.room_code.toUpperCase(),
    capacity: cap,
    booked_user_ids: [params.host_id],
    created_at: new Date().toISOString(),
  };
}

export function toggleBookingSeat(
  booking: CampusBooking,
  userId: string
): { ok: boolean; booking: CampusBooking; reason?: 'FULL' } {
  const alreadyBooked = booking.booked_user_ids.includes(userId);
  if (alreadyBooked) {
    return {
      ok: true,
      booking: {
        ...booking,
        booked_user_ids: booking.booked_user_ids.filter((id) => id !== userId),
      },
    };
  }
  if (booking.booked_user_ids.length >= booking.capacity) {
    return { ok: false, booking, reason: 'FULL' };
  }
  return {
    ok: true,
    booking: {
      ...booking,
      booked_user_ids: [...booking.booked_user_ids, userId],
    },
  };
}

export function removeBooking(
  bookings: CampusBooking[],
  bookingId: string
): CampusBooking[] {
  return bookings.filter((b) => b.id !== bookingId);
}
