
from django.db import transaction, IntegrityError
from django.utils import timezone
from django.contrib.auth.models import User

from rest_framework.exceptions import ValidationError, NotFound

from movies.models import Movie, Seat

from .models import Booking, BookingSeat
from .utils import calculate_booking_price


def get_existing_booking(user, idempotency_key):
    """
    Find an existing booking using the correct idempotency key.
    """
    if user is not None:
        return Booking.objects.filter(
            user=user,
            idempotency_key=idempotency_key
        ).first()

    return Booking.objects.filter(
        guest_idempotency_key=idempotency_key
    ).first()


def validate_existing_booking(booking, movie_id, seat_ids):
    """
    Ensure a repeated request uses the same movie and seats.
    """
    existing_seat_ids = set(
        booking.booking_seats.values_list('seat_id', flat=True)
    )

    if (
        booking.movie_id != int(movie_id)
        or existing_seat_ids != set(seat_ids)
    ):
        raise ValidationError(
            "This idempotency key was already used "
            "for a different booking request."
        )

    return booking, False


@transaction.atomic
def create_booking(user, movie_id, seat_ids, idempotency_key):
    """
    Create a booking for either a registered user or a guest.

    For guests, idempotency_key is stored in guest_idempotency_key.
    """

    # Validate seat IDs.
    if not isinstance(seat_ids, list) or not seat_ids:
        raise ValidationError("Please select at least one seat.")

    if any(
        isinstance(seat_id, bool) or not isinstance(seat_id, int)
        for seat_id in seat_ids
    ):
        raise ValidationError("Seat IDs must be integers.")

    if len(seat_ids) != len(set(seat_ids)):
        raise ValidationError("Duplicate seats are not allowed.")

    # Validate idempotency key.
    if (
        not isinstance(idempotency_key, str)
        or not idempotency_key.strip()
        or len(idempotency_key) > 100
    ):
        raise ValidationError("A valid idempotency key is required.")

    idempotency_key = idempotency_key.strip()

    # Enforce the maximum booking size.
    if len(seat_ids) > 6:
        raise ValidationError("You can select a maximum of 6 seats.")

    # Serialize requests from the same authenticated user.
    if user is not None:
        if not user.is_authenticated:
            user = None
        else:
            User.objects.select_for_update().get(pk=user.pk)

    # Check for an already processed request.
    existing_booking = get_existing_booking(
        user,
        idempotency_key
    )

    if existing_booking:
        return validate_existing_booking(
            existing_booking,
            movie_id,
            seat_ids
        )

    # Validate movie ID.
    try:
        movie_id = int(movie_id)
        movie = Movie.objects.get(id=movie_id)
    except (Movie.DoesNotExist, ValueError, TypeError):
        raise ValidationError("Movie not found.")

    # Prevent bookings after the movie has started.
    if movie.show_time <= timezone.now():
        raise ValidationError(
            "Cannot book seats after the movie has started."
        )

    # Calculate booking price using the existing pricing utility.
    try:
        pricing = calculate_booking_price(len(seat_ids))
    except ValueError as error:
        raise ValidationError(str(error))

    # Lock selected seats to prevent concurrent double booking.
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

    # Another identical request may have completed while this
    # request was waiting for the seat locks.
    existing_booking = get_existing_booking(
        user,
        idempotency_key
    )

    if existing_booking:
        return validate_existing_booking(
            existing_booking,
            movie_id,
            seat_ids
        )

    if any(seat.is_booked for seat in seats):
        raise ValidationError(
            "One or more seats are already booked."
        )

    # Create booking and its seat records inside a savepoint.
    try:
        with transaction.atomic():

            booking_data = {
                'user': user,
                'movie': movie,
                'total_seats': len(seats),
                'total_amount': pricing['final_amount'],
                'status': 'CONFIRMED',
            }

            if user is not None:
                booking_data['idempotency_key'] = idempotency_key
            else:
                booking_data['guest_idempotency_key'] = idempotency_key

            booking = Booking.objects.create(**booking_data)

            BookingSeat.objects.bulk_create([
                BookingSeat(
                    booking=booking,
                    seat=seat
                )
                for seat in seats
            ])

            Seat.objects.filter(
                id__in=[seat.id for seat in seats]
            ).update(is_booked=True)

    except IntegrityError:
        # Handle simultaneous requests using the same guest key.
        existing_booking = get_existing_booking(
            user,
            idempotency_key
        )

        if existing_booking:
            return validate_existing_booking(
                existing_booking,
                movie_id,
                seat_ids
            )

        raise

    return booking, True


@transaction.atomic
def cancel_booking(user, booking_id, access_token=None):
    """
    Cancel a registered user's booking or a guest booking.

    Registered users must own the booking.
    Guests must provide their private access token.
    """

    try:
        booking_query = Booking.objects.select_for_update()

        if user is not None and user.is_authenticated:
            booking = booking_query.get(
                id=booking_id,
                user=user
            )
        else:
            if not access_token:
                raise NotFound("Booking not found.")

            booking = booking_query.get(
                id=booking_id,
                user__isnull=True,
                access_token=access_token
            )

    except (Booking.DoesNotExist, ValueError, TypeError):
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

    # Lock seats before releasing them.
    list(
        Seat.objects.select_for_update()
        .filter(id__in=seat_ids)
        .order_by('id')
    )

    # Release seats.
    Seat.objects.filter(
        id__in=seat_ids
    ).update(is_booked=False)

    # Update booking status.
    booking.status = 'CANCELLED'
    booking.save(update_fields=['status'])

    return booking
