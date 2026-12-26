
from rest_framework import serializers
from .models import Movie, Seat
from django.db.models import IntegerField
from django.db.models.functions import Cast, Substr


class SeatSerializer(serializers.ModelSerializer):
    class Meta:
        model = Seat
        fields = ['id', 'seat_number', 'is_booked']


class MovieSerializer(serializers.ModelSerializer):
    seats = serializers.SerializerMethodField()

    def get_seats(self, obj):
        seats = obj.seats.annotate(
            seat_order=Cast(
                Substr('seat_number', 2),
                IntegerField()
            )
        ).order_by('seat_order')

        return SeatSerializer(seats, many=True).data

    class Meta:
        model = Movie
        fields = [
            'id',
            'title',
            'description',
            'duration',
            'show_time',
            'poster_url',
            'seats',
        ]
