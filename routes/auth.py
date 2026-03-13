"""
Authentication routes
  GET  /login          → render login page
  GET  /signup         → render signup page
  POST /api/auth/signup  → register new user, set JWT cookie, return JSON
  POST /api/auth/login   → verify credentials, set JWT cookie, return JSON
  POST /api/auth/logout  → clear JWT cookie
"""
import re
from datetime import datetime, timezone

import jwt
from flask import (
    Blueprint,
    Response,
    current_app,
    jsonify,
    make_response,
    redirect,
    render_template,
    request,
    url_for,
)
from werkzeug.exceptions import BadRequest

from models import db
from models.user import User

auth_bp = Blueprint("auth", __name__)

# ── helpers ───────────────────────────────────────────────────────────────────

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _build_token(user_id: int) -> str:
    cfg = current_app.config
    payload = {
        "sub": user_id,
        "iat": datetime.now(timezone.utc),
        "exp": datetime.now(timezone.utc) + cfg["JWT_ACCESS_TOKEN_EXPIRES"],
    }
    return jwt.encode(payload, cfg["SECRET_KEY"], algorithm=cfg["JWT_ALGORITHM"])


def _set_cookie(response: Response, token: str) -> None:
    cfg = current_app.config
    response.set_cookie(
        cfg["JWT_COOKIE_NAME"],
        token,
        httponly=cfg["JWT_COOKIE_HTTPONLY"],
        secure=cfg["JWT_COOKIE_SECURE"],
        samesite=cfg["JWT_COOKIE_SAMESITE"],
        max_age=int(cfg["JWT_ACCESS_TOKEN_EXPIRES"].total_seconds()),
    )


def _clear_cookie(response: Response) -> None:
    cfg = current_app.config
    response.delete_cookie(cfg["JWT_COOKIE_NAME"])


# ── page routes ───────────────────────────────────────────────────────────────

@auth_bp.get("/login")
def login_page():
    return render_template("login.html")


@auth_bp.get("/signup")
def signup_page():
    return render_template("signup.html")


# ── API routes ────────────────────────────────────────────────────────────────

@auth_bp.post("/api/auth/signup")
def signup():
    data: dict = request.get_json(silent=True) or {}

    username: str = (data.get("username") or "").strip()
    email: str = (data.get("email") or "").strip().lower()
    password: str = data.get("password") or ""

    # ── Validate inputs ──────────────────────────────────────────────────────
    errors = {}
    if not username or len(username) < 3:
        errors["username"] = "Username must be at least 3 characters."
    if not EMAIL_RE.match(email):
        errors["email"] = "Invalid e-mail address."
    if len(password) < 8:
        errors["password"] = "Password must be at least 8 characters."
    if errors:
        return jsonify({"errors": errors}), 422

    # ── Uniqueness check ─────────────────────────────────────────────────────
    if User.query.filter_by(username=username).first():
        return jsonify({"errors": {"username": "Username already taken."}}), 409
    if User.query.filter_by(email=email).first():
        return jsonify({"errors": {"email": "E-mail already registered."}}), 409

    # ── Create user ──────────────────────────────────────────────────────────
    user = User(username=username, email=email)
    user.set_password(password)
    db.session.add(user)
    db.session.commit()

    token = _build_token(user.id)
    resp = make_response(
        jsonify({"message": "Account created successfully.", "user": user.to_dict()}),
        201,
    )
    _set_cookie(resp, token)
    return resp


@auth_bp.post("/api/auth/login")
def login():
    data: dict = request.get_json(silent=True) or {}

    identifier: str = (data.get("identifier") or "").strip().lower()
    password: str = data.get("password") or ""

    if not identifier or not password:
        return jsonify({"message": "Username/e-mail and password are required."}), 400

    # Accept either username or e-mail as identifier
    user: User | None = (
        User.query.filter_by(email=identifier).first()
        or User.query.filter(
            db.func.lower(User.username) == identifier
        ).first()
    )

    if user is None or not user.check_password(password):
        return jsonify({"message": "Invalid credentials."}), 401

    token = _build_token(user.id)
    resp = make_response(
        jsonify({"message": "Logged in successfully.", "user": user.to_dict()}),
        200,
    )
    _set_cookie(resp, token)
    return resp


@auth_bp.post("/api/auth/logout")
def logout():
    resp = make_response(jsonify({"message": "Logged out."}), 200)
    _clear_cookie(resp)
    return resp
