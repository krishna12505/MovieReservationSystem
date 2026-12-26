from django.urls import path
from .views import movie_list, available_seats

urlpatterns = [
    path('', movie_list, name='movie-list'),
    path(
        '<int:movie_id>/available-seats/',
        available_seats,
        name='available-seats'
    ),
]