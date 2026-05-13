from celery import Celery
import os
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), ".env"))

redis_url = os.environ.get("REDIS_URL", "redis://localhost:6379/0")

celery_app = Celery("workflow_worker", broker=redis_url, backend=redis_url)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
)

celery_app.conf.beat_schedule = {
    'check-scheduled-workflows-every-minute': {
        'task': 'app.worker.tasks.check_scheduled_workflows',
        'schedule': 60.0,
    },
}

# Load tasks
celery_app.autodiscover_tasks(['app.worker.tasks'])
