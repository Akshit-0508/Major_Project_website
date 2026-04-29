from fastapi import APIRouter, Response, status as http_status
from sqlalchemy.exc import SQLAlchemyError

from app.db.session import check_db_connection

router = APIRouter(tags=["health"])


@router.get("/health")
async def health_check(response: Response) -> dict:
    db_ok = False

    try:
        db_ok = check_db_connection()
    except SQLAlchemyError:
        db_ok = False

    overall_status = "ok" if db_ok else "degraded"

    if overall_status != "ok":
        response.status_code = http_status.HTTP_503_SERVICE_UNAVAILABLE

    return {
        "status": overall_status,
        "components": {
            "database": "ok" if db_ok else "down",
        },
    }
