
from django.urls import path
from .views import (
    create_booking_api,
    cancel_booking_api,
    booking_history_api,
    booking_detail_api,
)

urlpatterns = [
    path('create/', create_booking_api, name='create-booking'),

    path('history/', booking_history_api, name='booking-history'),

    path(
        '<int:booking_id>/cancel/',
        cancel_booking_api,
        name='cancel-booking'
    ),

    path(
        '<int:booking_id>/',
        booking_detail_api,
        name='booking-detail'
    ),
]
