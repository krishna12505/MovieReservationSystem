
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status
from django.db.models import IntegerField
from django.db.models.functions import Cast, Substr
from .models import Movie
from .serializers import MovieSerializer, SeatSerializer


@api_view(['GET'])
@permission_classes([AllowAny])
def movie_list(request):
    movies = Movie.objects.all().order_by('show_time')
    serializer = MovieSerializer(movies, many=True)
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([AllowAny])
def available_seats(request, movie_id):
    try:
        movie = Movie.objects.get(id=movie_id)
    except Movie.DoesNotExist:
        return Response(
            {"error": "Movie not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    seats = movie.seats.filter(is_booked=False).annotate(
        seat_order=Cast(Substr('seat_number', 2), IntegerField())
    ).order_by('seat_order')

    serializer = SeatSerializer(seats, many=True)

    return Response({
        "movie_id": movie.id,
        "movie_title": movie.title,
        "available_seats": serializer.data
    })
