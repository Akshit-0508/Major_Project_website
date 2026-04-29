import json
from datetime import date
from typing import Any

import jwt
from fastapi import APIRouter, Depends, HTTPException, status as http_status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.config.settings import settings
from app.db.session import get_db
from app.models.user import User

router = APIRouter(prefix="/user", tags=["user"])
security = HTTPBearer(auto_error=False)


class VisitedLocation(BaseModel):
    id: str | None = None
    city: str
    country: str
    lat: float
    lon: float
    date_visited: str | None = None
    notes: str | None = None


class UserProfileUpdateRequest(BaseModel):
    name: str | None = None
    age: int | None = None
    dob: date | None = None
    phone: str | None = None
    gender: str | None = None
    marital_status: str | None = None
    city_of_residence: str | None = None
    travel_preferences: dict[str, list[str]] | list[str] = Field(default_factory=dict)
    visited_locations: list[VisitedLocation] = Field(default_factory=list)


class UserProfileResponse(BaseModel):
    name: str | None
    email: str
    age: int | None
    dob: date | None
    phone: str | None
    gender: str | None
    marital_status: str | None
    city_of_residence: str | None
    travel_preferences: dict[str, list[str]] | list[str]
    visited_locations: list[VisitedLocation]
    picture: str | None
    created_at: date | None


def _decode_user_email(credentials: HTTPAuthorizationCredentials | None) -> str:
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=http_status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid authorization token.",
        )

    try:
        payload = jwt.decode(
            credentials.credentials,
            settings.jwt_secret,
            algorithms=[settings.jwt_algorithm],
        )
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=http_status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token.",
        ) from exc

    email = payload.get("sub")
    if not isinstance(email, str) or not email:
        raise HTTPException(
            status_code=http_status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload.",
        )

    return email.lower()


def _parse_json_value(raw_value: str | None, fallback: Any) -> Any:
    if not raw_value:
        return fallback

    try:
        parsed = json.loads(raw_value)
        if isinstance(parsed, (list, dict)):
            return parsed
    except json.JSONDecodeError:
        return fallback

    return fallback


def _get_user_by_token(
    db: Session, credentials: HTTPAuthorizationCredentials | None
) -> User:
    email = _decode_user_email(credentials)
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(status_code=http_status.HTTP_404_NOT_FOUND, detail="User not found.")
    return user


def _build_profile_response(user: User) -> UserProfileResponse:
    return UserProfileResponse(
        name=user.name,
        email=user.email,
        age=user.age,
        dob=user.dob,
        phone=user.phone_number,
        gender=user.gender,
        marital_status=user.marital_status,
        city_of_residence=user.city_of_residence,
        travel_preferences=_parse_json_value(user.travel_preferences, {}),
        visited_locations=[
            VisitedLocation.model_validate(item)
            for item in _parse_json_value(user.visited_locations, [])
        ],
        picture=user.picture,
        created_at=user.created_at.date() if user.created_at else None,
    )


@router.get("/profile", response_model=UserProfileResponse)
async def get_user_profile(
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials | None = Depends(security),
) -> UserProfileResponse:
    user = _get_user_by_token(db, credentials)
    return _build_profile_response(user)


@router.put("/profile", response_model=UserProfileResponse)
async def update_user_profile(
    payload: UserProfileUpdateRequest,
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials | None = Depends(security),
) -> UserProfileResponse:
    user = _get_user_by_token(db, credentials)

    user.name = payload.name
    user.age = payload.age
    user.dob = payload.dob
    user.phone_number = payload.phone
    user.gender = payload.gender
    user.marital_status = payload.marital_status
    user.city_of_residence = payload.city_of_residence
    user.travel_preferences = json.dumps(payload.travel_preferences)
    user.visited_locations = json.dumps([location.model_dump() for location in payload.visited_locations])

    db.commit()
    db.refresh(user)

    return _build_profile_response(user)
