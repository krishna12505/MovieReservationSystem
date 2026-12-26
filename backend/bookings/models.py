
from django.db import models
from django.contrib.auth.models import User
from movies.models import Movie, Seat


class Booking(models.Model):

    STATUS_CHOICES = [
        ('CONFIRMED', 'Confirmed'),
        ('CANCELLED', 'Cancelled'),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='bookings'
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

    # Prevent duplicate booking submissions
    idempotency_key = models.CharField(
        max_length=100,
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'idempotency_key'],
                name='unique_user_booking_idempotency'
            )
        ]

    def __str__(self):
        return f"Booking {self.id} - {self.user.username}"


class BookingSeat(models.Model):

    booking = models.ForeignKey(
        Booking,
        on_delete=models.CASCADE,
        related_name='booking_seats'
    )

    seat = models.ForeignKey(
        Seat,
        on_delete=models.PROTECT,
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
        return f"{self.booking.id} - {self.seat.seat_number}"
