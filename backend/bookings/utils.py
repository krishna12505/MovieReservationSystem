
from decimal import Decimal


SEAT_PRICE = Decimal("150.00")
DISCOUNT_RATE = Decimal("0.15")
MIN_DISCOUNT_SEATS = 4
MAX_SEATS_PER_BOOKING = 6


def calculate_booking_price(number_of_seats):

    if number_of_seats < 1:
        raise ValueError("Select at least one seat.")

    if number_of_seats > MAX_SEATS_PER_BOOKING:
        raise ValueError("You can book a maximum of 6 seats.")

    original_amount = SEAT_PRICE * number_of_seats

    discount = Decimal("0.00")

    if number_of_seats >= MIN_DISCOUNT_SEATS:
        discount = original_amount * DISCOUNT_RATE

    final_amount = original_amount - discount

    return {
        "original_amount": original_amount,
        "discount": discount,
        "final_amount": final_amount,
    }
