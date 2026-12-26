
import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


def generate_booking_access_tokens(apps, schema_editor):
    Booking = apps.get_model('bookings', 'Booking')
    database = schema_editor.connection.alias

    for booking in Booking.objects.using(database).filter(
        access_token__isnull=True
    ).iterator():
        booking.access_token = uuid.uuid4()
        booking.save(
            using=database,
            update_fields=['access_token']
        )


class Migration(migrations.Migration):

    dependencies = [
        ('bookings', '0002_booking_idempotency_key_and_more'),
        ('movies', '0002_movie_poster_url'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [

        # The access_token column already exists in TiDB.
        # Register it in Django's migration state without adding it again.
        migrations.SeparateDatabaseAndState(
            database_operations=[],
            state_operations=[
                migrations.AddField(
                    model_name='booking',
                    name='access_token',
                    field=models.UUIDField(
                        null=True,
                        editable=False
                    ),
                ),
            ],
        ),

        migrations.RunPython(
            generate_booking_access_tokens,
            migrations.RunPython.noop
        ),

        # Make access_token non-null before adding its unique constraint.
        migrations.AlterField(
            model_name='booking',
            name='access_token',
            field=models.UUIDField(
                default=uuid.uuid4,
                editable=False
            ),
        ),

        # Add the guest idempotency column without a unique constraint.
        migrations.AddField(
            model_name='booking',
            name='guest_idempotency_key',
            field=models.CharField(
                max_length=100,
                null=True,
                blank=True
            ),
        ),

        # Allow bookings without a registered user.
        migrations.AlterField(
            model_name='booking',
            name='user',
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name='bookings',
                to=settings.AUTH_USER_MODEL
            ),
        ),

        # Keep the BookingSeat relationship consistent with the model.
        migrations.AlterField(
            model_name='bookingseat',
            name='seat',
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.CASCADE,
                related_name='booking_seats',
                to='movies.seat'
            ),
        ),

        # Create unique constraints separately from column creation.
        migrations.AddConstraint(
            model_name='booking',
            constraint=models.UniqueConstraint(
                fields=('guest_idempotency_key',),
                name='uniq_guest_booking_idem'
            ),
        ),

        migrations.AddConstraint(
            model_name='booking',
            constraint=models.UniqueConstraint(
                fields=('access_token',),
                name='uniq_booking_access_token'
            ),
        ),
    ]
