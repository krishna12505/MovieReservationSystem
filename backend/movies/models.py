
from django.db import models


class Movie(models.Model):
    title = models.CharField(max_length=200)

    description = models.TextField(blank=True)

    duration = models.PositiveIntegerField(
        help_text="Movie duration in minutes"
    )

    show_time = models.DateTimeField()

    # Movie poster image URL
    poster_url = models.URLField(
        max_length=500,
        blank=True,
        null=True
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title


class Seat(models.Model):
    movie = models.ForeignKey(
        Movie,
        on_delete=models.CASCADE,
        related_name="seats"
    )

    seat_number = models.CharField(max_length=10)

    is_booked = models.BooleanField(default=False)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["movie", "seat_number"],
                name="unique_seat_per_movie"
            )
        ]

    def __str__(self):
        return f"{self.movie.title} - {self.seat_number}"
