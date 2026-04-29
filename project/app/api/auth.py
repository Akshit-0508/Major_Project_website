from datetime import datetime, timedelta, timezone

import jwt
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.config.settings import settings
from app.db.session import get_db
from app.models.user import User
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["auth"])
security = HTTPBearer(auto_error=False)


class GoogleAuthRequest(BaseModel):
    token: str = Field(..., min_length=1)


class GoogleAuthResponse(BaseModel):
    message: str
    email: str | None = None
    skip_otp: bool = False
    access_token: str | None = None
    user_name: str | None = None
    user_picture: str | None = None
    needs_password_setup: bool = False


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=1)
    email: str = Field(..., min_length=1)
    password: str = Field(..., min_length=8)


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=1)
    password: str = Field(..., min_length=1)


class LoginResponse(BaseModel):
    access_token: str
    token_type: str
    user_name: str | None
    user_picture: str | None


class ForgotPasswordRequest(BaseModel):
    email: str = Field(..., min_length=1)


class ResetPasswordRequest(BaseModel):
    email: str = Field(..., min_length=1)
    otp: str = Field(..., min_length=6, max_length=6)
    password: str = Field(..., min_length=8)


class SetPasswordRequest(BaseModel):
    password: str = Field(..., min_length=8)


class PasswordAuthResponse(BaseModel):
    access_token: str
    token_type: str
    user_name: str | None
    user_picture: str | None


def _decode_user_email(credentials: HTTPAuthorizationCredentials | None) -> str:
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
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
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token.",
        ) from exc

    email = payload.get("sub")
    if not isinstance(email, str) or not email:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload.",
        )

    return email.lower()


def _issue_password_response(user: User) -> PasswordAuthResponse:
    token = AuthService.create_access_token(user)
    return PasswordAuthResponse(
        access_token=token,
        token_type="bearer",
        user_name=user.name,
        user_picture=user.picture,
    )


class VerifyOtpRequest(BaseModel):
    email: str
    otp: str = Field(..., min_length=6, max_length=6)


class VerifyOtpResponse(BaseModel):
    message: str
    access_token: str
    token_type: str
    user_name: str | None
    user_picture: str | None


class ResendOtpRequest(BaseModel):
    email: str


@router.post("/google", response_model=GoogleAuthResponse, status_code=status.HTTP_200_OK)
async def google_auth(payload: GoogleAuthRequest, db: Session = Depends(get_db)) -> GoogleAuthResponse:
    """Authenticate Google user, issue OTP, and return target email for verification."""
    profile = AuthService.verify_google_token(payload.token)
    user = AuthService.get_or_create_user(
        db=db,
        email=str(profile["email"]),
        name=profile.get("name") if isinstance(profile.get("name"), str) else None,
        picture=profile.get("picture") if isinstance(profile.get("picture"), str) else None,
    )

    if user.last_login_at and (datetime.now(timezone.utc) - user.last_login_at) < timedelta(days=7):
        token = AuthService.create_access_token(user)
        AuthService.touch_last_login(db, user)
        return GoogleAuthResponse(
            message="Login successful",
            email=user.email,
            skip_otp=True,
            access_token=token,
            user_name=user.name,
            user_picture=user.picture,
            needs_password_setup=not bool(user.password_hash),
        )

    otp = AuthService.generate_otp()
    user.otp_code = otp
    user.otp_expires_at = datetime.now(timezone.utc) + timedelta(minutes=10)
    db.commit()

    AuthService.send_otp_email(user.email, otp)

    return GoogleAuthResponse(
        message="OTP sent",
        email=user.email,
    )


@router.post("/register", status_code=status.HTTP_200_OK)
async def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> dict[str, str]:
    email = payload.email.strip().lower()
    existing_user = db.query(User).filter(User.email == email).first()
    if existing_user:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already exists.")

    user = User(
        name=payload.name.strip(),
        email=email,
        password_hash=AuthService.hash_password(payload.password),
        picture=None,
        dob=None,
        phone_number=None,
    )
    db.add(user)
    db.commit()

    return {"message": "Account created successfully"}


@router.post("/login", response_model=LoginResponse, status_code=status.HTTP_200_OK)
async def login(payload: LoginRequest, db: Session = Depends(get_db)) -> LoginResponse:
    user = AuthService.get_user_for_login(db, payload.email)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")

    if not user.password_hash or not AuthService.verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")

    token = AuthService.create_access_token(user)
    AuthService.touch_last_login(db, user)
    return LoginResponse(
        access_token=token,
        token_type="bearer",
        user_name=user.name,
        user_picture=user.picture,
    )


@router.post("/forgot-password", status_code=status.HTTP_200_OK)
async def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)) -> dict[str, str]:
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user:
      raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No account found with this email.")

    otp = AuthService.generate_otp()
    user.otp_code = otp
    user.otp_expires_at = datetime.now(timezone.utc) + timedelta(minutes=10)
    db.commit()

    AuthService.send_otp_email(user.email, otp)
    return {"message": "Password reset code sent successfully"}


@router.post("/reset-password", response_model=PasswordAuthResponse, status_code=status.HTTP_200_OK)
async def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)) -> PasswordAuthResponse:
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No account found with this email.")

    if not user.otp_code or not user.otp_expires_at:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No reset code requested. Please try again.")

    if datetime.now(timezone.utc) > user.otp_expires_at:
        user.otp_code = None
        user.otp_expires_at = None
        db.commit()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Reset code has expired. Please try again.")

    if user.otp_code != payload.otp:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid reset code. Please try again.")

    user.password_hash = AuthService.hash_password(payload.password)
    user.otp_code = None
    user.otp_expires_at = None
    AuthService.touch_last_login(db, user)
    return _issue_password_response(user)


@router.post("/set-password", response_model=PasswordAuthResponse, status_code=status.HTTP_200_OK)
async def set_password(
    payload: SetPasswordRequest,
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials | None = Depends(security),
) -> PasswordAuthResponse:
    email = _decode_user_email(credentials)
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    user.password_hash = AuthService.hash_password(payload.password)
    AuthService.touch_last_login(db, user)
    return _issue_password_response(user)


@router.post("/verify-otp", response_model=VerifyOtpResponse, status_code=status.HTTP_200_OK)
async def verify_otp(payload: VerifyOtpRequest, db: Session = Depends(get_db)) -> VerifyOtpResponse:
    user = AuthService.verify_otp(db, payload.email, payload.otp)
    token = AuthService.create_access_token(user)
    AuthService.touch_last_login(db, user)
    return VerifyOtpResponse(
        message="Login successful",
        access_token=token,
        token_type="bearer",
        user_name=user.name,
        user_picture=user.picture,
    )


@router.post("/resend-otp", status_code=status.HTTP_200_OK)
async def resend_otp(payload: ResendOtpRequest, db: Session = Depends(get_db)) -> dict[str, str]:
    user = db.query(User).filter(User.email == payload.email).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    otp = AuthService.generate_otp()
    user.otp_code = otp
    user.otp_expires_at = datetime.now(timezone.utc) + timedelta(minutes=10)
    db.commit()

    AuthService.send_otp_email(user.email, otp)
    return {"message": "OTP resent successfully"}
