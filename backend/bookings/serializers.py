from rest_framework import serializers
from .models import Booking, BookingSeat


class BookingSeatSerializer(serializers.ModelSerializer):
    seat_number = serializers.CharField(
        source='seat.seat_number',
        read_only=True
    )

    class Meta:
        model = BookingSeat
        fields = ['id', 'seat', 'seat_number']


class BookingSerializer(serializers.ModelSerializer):
    booking_seats = BookingSeatSerializer(
        many=True,
        read_only=True
    )

    class Meta:
        model = Booking
        fields = [
            'id',
            'movie',
            'total_seats',
            'total_amount',
            'status',
            'created_at',
            'booking_seats',
        ]
        read_only_fields = fields