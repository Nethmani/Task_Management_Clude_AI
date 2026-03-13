"""
Shared JWT authentication utilities used by route blueprints.
"""
from functools import wraps
from typing import Callable

import jwt
from flask import current_app, jsonify, request

from models.user import User


def get_current_user() -> User | None:
    """
    Extract and verify the JWT from the HTTP-only cookie.
    Returns the matching User instance or None if the token is absent / invalid.
    """
    token: str | None = request.cookies.get(current_app.config["JWT_COOKIE_NAME"])
    if not token:
        return None
    try:
        payload = jwt.decode(
            token,
            current_app.config["SECRET_KEY"],
            algorithms=[current_app.config["JWT_ALGORITHM"]],
        )
        user_id: int = payload["sub"]
        return User.query.get(user_id)
    except jwt.PyJWTError:
        return None


def login_required(fn: Callable) -> Callable:
    """Decorator that rejects un-authenticated API requests with 401."""
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = get_current_user()
        if user is None:
            return jsonify({"message": "Authentication required."}), 401
        return fn(user, *args, **kwargs)
    return wrapper
