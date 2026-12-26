from django.shortcuts import render

# Create your views here.
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .services import create_booking, cancel_booking
from .serializers import BookingSerializer
from .models import Booking

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_booking_api(request):

    movie_id = request.data.get('movie_id')
    seat_ids = request.data.get('seat_ids')
    idempotency_key = request.headers.get('Idempotency-Key')

    if not idempotency_key:
        return Response(
            {"error": "Idempotency-Key header is required."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if len(idempotency_key) > 100:
        return Response(
            {"error": "Idempotency-Key cannot exceed 100 characters."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if not movie_id:
        return Response(
            {"error": "Movie ID is required."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if not isinstance(seat_ids, list):
        return Response(
            {"error": "Seat IDs must be provided as a list."},
            status=status.HTTP_400_BAD_REQUEST
        )

    booking, created = create_booking(
        user=request.user,
        movie_id=movie_id,
        seat_ids=seat_ids,
        idempotency_key=idempotency_key
    )

    serializer = BookingSerializer(booking)

    return Response(
        {
            "message": (
                "Booking created successfully."
                if created else
                "This booking request was already processed."
            ),
            "booking": serializer.data
        },
        status=(
            status.HTTP_201_CREATED
            if created else
            status.HTTP_200_OK
        )
    )

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def cancel_booking_api(request, booking_id):

    booking = cancel_booking(
        user=request.user,
        booking_id=booking_id
    )

    serializer = BookingSerializer(booking)

    return Response(
        {
            "message": "Booking cancelled successfully.",
            "booking": serializer.data
        },
        status=status.HTTP_200_OK
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def booking_history_api(request):

    bookings = (
        Booking.objects
        .filter(user=request.user)
        .select_related('movie')
        .prefetch_related('booking_seats__seat')
        .order_by('-created_at')
    )

    serializer = BookingSerializer(
        bookings,
        many=True
    )

    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def booking_detail_api(request, booking_id):

    try:
        booking = (
            Booking.objects
            .select_related('movie')
            .prefetch_related('booking_seats__seat')
            .get(
                id=booking_id,
                user=request.user
            )
        )

    except Booking.DoesNotExist:
        return Response(
            {"error": "Booking not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    serializer = BookingSerializer(booking)

    return Response(serializer.data)
