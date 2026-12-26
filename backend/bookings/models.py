
import uuid

from django.db import models
from django.contrib.auth.models import User
from movies.models import Movie, Seat


class Booking(models.Model):

    STATUS_CHOICES = [
        ('CONFIRMED', 'Confirmed'),
        ('CANCELLED', 'Cancelled'),
    ]

    # Allows both registered-user and guest bookings.
    user = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        related_name='bookings',
        null=True,
        blank=True
    )

    movie = models.ForeignKey(
        Movie,
        on_delete=models.CASCADE,
        related_name='bookings'
    )

    total_seats = models.PositiveIntegerField()

    total_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='CONFIRMED'
    )

    # Idempotency key for authenticated bookings.
    idempotency_key = models.CharField(
        max_length=100,
        null=True,
        blank=True
    )

    # Idempotency key for guest bookings.
    guest_idempotency_key = models.CharField(
        max_length=100,
        null=True,
        blank=True
    )

    # Private token used to access a guest's booking.
    access_token = models.UUIDField(
        default=uuid.uuid4,
        editable=False
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'idempotency_key'],
                name='unique_user_booking_idempotency'
            ),
            models.UniqueConstraint(
                fields=['guest_idempotency_key'],
                name='uniq_guest_booking_idem'
            ),
            models.UniqueConstraint(
                fields=['access_token'],
                name='uniq_booking_access_token'
            ),
        ]

    def __str__(self):
        return f"Booking {self.id}"


class BookingSeat(models.Model):

    booking = models.ForeignKey(
        Booking,
        on_delete=models.CASCADE,
        related_name='booking_seats'
    )

    seat = models.ForeignKey(
        Seat,
        on_delete=models.CASCADE,
        related_name='booking_seats'
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['booking', 'seat'],
                name='unique_seat_per_booking'
            )
        ]

    def __str__(self):
        return f"{self.booking_id} - {self.seat.seat_number}"
