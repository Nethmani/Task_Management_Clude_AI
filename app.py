"""
app.py – application factory & entry point
Run:  python app.py
"""
from flask import Flask

from config import Config
from models import db
from models.user import User    # noqa: F401 – ensure table is created
from models.task import Task    # noqa: F401 – ensure table is created
from routes import auth_bp, tasks_bp


def create_app(config_class: type = Config) -> Flask:
    """Application factory – creates and configures the Flask app."""
    app = Flask(__name__, template_folder="templates", static_folder="static")
    app.config.from_object(config_class)

    # ── Extensions ────────────────────────────────────────────────────────────
    db.init_app(app)

    # ── Blueprints ─────────────────────────────────────────────────────────────
    app.register_blueprint(auth_bp)
    app.register_blueprint(tasks_bp)

    # ── Create tables on first run ─────────────────────────────────────────────
    with app.app_context():
        db.create_all()

    return app


# ── Entry point ────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    application = create_app()
    application.run(
        debug=True,
        host="127.0.0.1",
        port=5000,
        use_reloader=True,
    )
