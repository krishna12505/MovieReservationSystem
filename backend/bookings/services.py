
from django.db import transaction
from django.utils import timezone
from django.contrib.auth.models import User

from rest_framework.exceptions import ValidationError, NotFound

from movies.models import Movie, Seat

from .models import Booking, BookingSeat
from .utils import calculate_booking_price


@transaction.atomic
def create_booking(user, movie_id, seat_ids, idempotency_key):

    # Validate seat IDs
    if not isinstance(seat_ids, list) or not seat_ids:
        raise ValidationError("Please select at least one seat.")

    if any(
        isinstance(seat_id, bool) or not isinstance(seat_id, int)
        for seat_id in seat_ids
    ):
        raise ValidationError("Seat IDs must be integers.")

    if len(seat_ids) != len(set(seat_ids)):
        raise ValidationError("Duplicate seats are not allowed.")

    if not idempotency_key:
        raise ValidationError("Idempotency key is required.")

    # Lock the user to serialize requests using the same account.
    User.objects.select_for_update().get(pk=user.pk)

    # Check whether this request was already processed.
    existing_booking = Booking.objects.filter(
        user=user,
        idempotency_key=idempotency_key
    ).first()

    if existing_booking:

        existing_seat_ids = set(
            existing_booking.booking_seats.values_list(
                'seat_id',
                flat=True
            )
        )

        requested_seat_ids = set(seat_ids)

        if (
            existing_booking.movie_id != int(movie_id)
            or existing_seat_ids != requested_seat_ids
        ):
            raise ValidationError(
                "This idempotency key was already used "
                "for a different booking request."
            )

        return existing_booking, False

    # Find movie
    try:
        movie = Movie.objects.get(id=movie_id)
    except (Movie.DoesNotExist, ValueError, TypeError):
        raise ValidationError("Movie not found.")

    # Check movie show time
    if movie.show_time <= timezone.now():
        raise ValidationError(
            "Cannot book seats after the movie has started."
        )

    # Calculate price
    try:
        pricing = calculate_booking_price(len(seat_ids))
    except ValueError as error:
        raise ValidationError(str(error))

    # Lock selected seats
    seats = list(
        Seat.objects.select_for_update()
        .filter(
            movie=movie,
            id__in=seat_ids
        )
        .order_by('id')
    )

    if len(seats) != len(seat_ids):
        raise ValidationError(
            "One or more selected seats are invalid."
        )

    if any(seat.is_booked for seat in seats):
        raise ValidationError(
            "One or more seats are already booked."
        )

    # Create booking
    booking = Booking.objects.create(
        user=user,
        movie=movie,
        total_seats=len(seats),
        total_amount=pricing['final_amount'],
        status='CONFIRMED',
        idempotency_key=idempotency_key
    )

    # Connect seats to booking
    BookingSeat.objects.bulk_create([
        BookingSeat(
            booking=booking,
            seat=seat
        )
        for seat in seats
    ])

    # Mark seats as booked
    Seat.objects.filter(
        id__in=[seat.id for seat in seats]
    ).update(is_booked=True)

    return booking, True


@transaction.atomic
def cancel_booking(user, booking_id):

    try:
        booking = Booking.objects.select_for_update().get(
            id=booking_id,
            user=user
        )
    except Booking.DoesNotExist:
        raise NotFound("Booking not found.")

    if booking.status != 'CONFIRMED':
        raise ValidationError(
            "This booking has already been cancelled."
        )

    seat_ids = list(
        BookingSeat.objects.filter(
            booking=booking
        ).values_list('seat_id', flat=True)
    )

    # Lock seats
    list(
        Seat.objects.select_for_update()
        .filter(id__in=seat_ids)
        .order_by('id')
    )

    # Release seats
    Seat.objects.filter(
        id__in=seat_ids
    ).update(is_booked=False)

    # Update booking status
    booking.status = 'CANCELLED'
    booking.save(update_fields=['status'])

    return booking
