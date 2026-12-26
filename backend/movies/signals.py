from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import Movie, Seat


@receiver(post_save, sender=Movie)
def create_movie_seats(sender, instance, created, **kwargs):

    if created:
        seats = [
            Seat(
                movie=instance,
                seat_number=f"A{i}"
            )
            for i in range(1, 21)
        ]

        Seat.objects.bulk_create(seats)
