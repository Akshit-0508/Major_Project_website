from datetime import datetime, timedelta, timezone
import json
from urllib import error as urllib_error
from urllib import request as urllib_request

import bcrypt
import jwt
from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.config.settings import settings
from app.models.user import User

GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo"


class AuthService:
    @staticmethod
    def hash_password(password: str) -> str:
        return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

    @staticmethod
    def verify_password(password: str, hashed: str) -> bool:
        return bcrypt.checkpw(password.encode(), hashed.encode())

    @staticmethod
    def verify_google_token(token: str) -> dict[str, str | None]:
        """Validate Google access token by calling Google's userinfo endpoint."""
        req = urllib_request.Request(
            GOOGLE_USERINFO_URL,
            headers={"Authorization": f"Bearer {token}"},
            method="GET",
        )

        try:
            with urllib_request.urlopen(req, timeout=10) as response:
                userinfo = json.loads(response.read().decode("utf-8"))
        except (urllib_error.URLError, urllib_error.HTTPError, json.JSONDecodeError) as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Google sign-in failed. Please try again.",
            ) from exc

        email = userinfo.get("email")
        if not email:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Google sign-in failed. Please try again.",
            )

        audience = userinfo.get("aud")
        if settings.google_client_id and audience and audience != settings.google_client_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Google sign-in failed. Please try again.",
            )

        return {
            "email": str(email).lower(),
            "name": userinfo.get("name"),
            "picture": userinfo.get("picture"),
        }

    @staticmethod
    def get_or_create_user(db: Session, email: str, name: str | None, picture: str | None) -> User:
        """Get user by email or create one from Google profile fields."""
        user = db.query(User).filter(User.email == email).first()

        if user:
            if name:
                user.name = name
            if picture:
                user.picture = picture
            db.commit()
            db.refresh(user)
            return user

        user = User(
            email=email,
            name=name or email.split("@")[0],
            picture=picture,
            password_hash=None,
            dob=None,
            phone_number=None,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    @staticmethod
    def get_user_for_login(db: Session, identifier: str) -> User | None:
        normalized = identifier.strip().lower()
        user = db.query(User).filter(User.email == normalized).first()
        if user:
            return user

        return db.query(User).filter(func.lower(User.name) == normalized).first()

    @staticmethod
    def touch_last_login(db: Session, user: User) -> User:
        user.last_login_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(user)
        return user

    @staticmethod
    def create_access_token(user: User) -> str:
        """Create a signed JWT access token for authenticated user."""
        expires_at = datetime.now(timezone.utc) + timedelta(minutes=settings.jwt_access_token_expires_minutes)
        payload = {
            "sub": user.email,
            "user_id": str(user.id),
            "exp": expires_at,
            "type": "access",
        }
        return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)

    @staticmethod
    def generate_otp() -> str:
        import secrets

        return str(secrets.randbelow(900000) + 100000)

    @staticmethod
    def send_otp_email(to_email: str, otp: str) -> None:
        import smtplib
        from email.mime.multipart import MIMEMultipart
        from email.mime.text import MIMEText

        subject = "Your Nomad.ai verification code"

        html_body = f"""
        <div style="font-family: Arial, sans-serif; max-width: 480px;
                    margin: 0 auto; padding: 32px; background: #020617;
                    color: #e2e8f0; border-radius: 16px;">
          <h1 style="color: #22d3ee; font-size: 24px; margin-bottom: 8px;">
            Nomad.ai
          </h1>
          <p style="color: #94a3b8; margin-bottom: 24px;">
            Your verification code is:
          </p>
          <div style="background: #0f172a; border: 1px solid #1e3a5f;
                      border-radius: 12px; padding: 24px; text-align: center;
                      margin-bottom: 24px;">
            <span style="font-size: 40px; font-weight: bold;
                         letter-spacing: 12px; color: #22d3ee;">
              {otp}
            </span>
          </div>
          <p style="color: #64748b; font-size: 13px;">
            This code expires in 10 minutes. Do not share it with anyone.
          </p>
        </div>
        """

        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = settings.email_from
        msg["To"] = to_email
        msg.attach(MIMEText(html_body, "html"))

        try:
            with smtplib.SMTP(settings.smtp_host, settings.smtp_port) as server:
                server.ehlo()
                server.starttls()
                server.login(settings.smtp_user, settings.smtp_password)
                server.sendmail(settings.email_from, to_email, msg.as_string())
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to send verification email. Please try again.",
            ) from exc

    @staticmethod
    def verify_otp(db: Session, email: str, otp: str) -> User:
        user = db.query(User).filter(User.email == email).first()

        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No account found with this email.",
            )

        if not user.otp_code or not user.otp_expires_at:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No OTP requested. Please sign in again.",
            )

        if datetime.now(timezone.utc) > user.otp_expires_at:
            user.otp_code = None
            user.otp_expires_at = None
            db.commit()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="OTP has expired. Please sign in again.",
            )

        if user.otp_code != otp:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid OTP. Please try again.",
            )

        user.otp_code = None
        user.otp_expires_at = None
        db.commit()
        db.refresh(user)
        return user

