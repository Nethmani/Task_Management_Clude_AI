"""
Task routes
  GET    /dashboard          → render dashboard page (protected)
  GET    /api/tasks          → list current user's tasks (JSON)
  POST   /api/tasks          → create task             (JSON)
  GET    /api/tasks/<id>     → get single task         (JSON)
  PUT    /api/tasks/<id>     → update task             (JSON)
  DELETE /api/tasks/<id>     → delete task             (JSON)
"""
from flask import Blueprint, jsonify, redirect, render_template, request, url_for

from models import db
from models.task import Task, TaskStatus
from routes.auth_utils import get_current_user, login_required

tasks_bp = Blueprint("tasks", __name__)

# ── Page route ────────────────────────────────────────────────────────────────

@tasks_bp.get("/dashboard")
def dashboard():
    user = get_current_user()
    if user is None:
        return redirect(url_for("auth.login_page"))
    return render_template("dashboard.html", user=user)


@tasks_bp.get("/")
def index():
    user = get_current_user()
    if user:
        return redirect(url_for("tasks.dashboard"))
    return redirect(url_for("auth.login_page"))


# ── API routes ────────────────────────────────────────────────────────────────

@tasks_bp.get("/api/tasks")
@login_required
def list_tasks(current_user):
    status_filter = request.args.get("status")
    query = Task.query.filter_by(user_id=current_user.id)
    if status_filter in TaskStatus.ALL:
        query = query.filter_by(status=status_filter)
    tasks = query.order_by(Task.created_at.desc()).all()
    return jsonify({"tasks": [t.to_dict() for t in tasks]}), 200


@tasks_bp.post("/api/tasks")
@login_required
def create_task(current_user):
    data: dict = request.get_json(silent=True) or {}

    title: str = (data.get("title") or "").strip()
    description: str = (data.get("description") or "").strip()
    status: str = (data.get("status") or TaskStatus.PENDING).strip()

    errors = {}
    if not title:
        errors["title"] = "Title is required."
    if len(title) > 200:
        errors["title"] = "Title must not exceed 200 characters."
    if status not in TaskStatus.ALL:
        errors["status"] = f"Status must be one of: {', '.join(TaskStatus.ALL)}."
    if errors:
        return jsonify({"errors": errors}), 422

    task = Task(
        title=title,
        description=description,
        status=status,
        user_id=current_user.id,
    )
    db.session.add(task)
    db.session.commit()
    return jsonify({"message": "Task created.", "task": task.to_dict()}), 201


@tasks_bp.get("/api/tasks/<int:task_id>")
@login_required
def get_task(current_user, task_id: int):
    task = _get_owned_task(task_id, current_user.id)
    if task is None:
        return jsonify({"message": "Task not found."}), 404
    return jsonify({"task": task.to_dict()}), 200


@tasks_bp.put("/api/tasks/<int:task_id>")
@login_required
def update_task(current_user, task_id: int):
    task = _get_owned_task(task_id, current_user.id)
    if task is None:
        return jsonify({"message": "Task not found."}), 404

    data: dict = request.get_json(silent=True) or {}
    errors = {}

    if "title" in data:
        title = (data["title"] or "").strip()
        if not title:
            errors["title"] = "Title cannot be empty."
        elif len(title) > 200:
            errors["title"] = "Title must not exceed 200 characters."
        else:
            task.title = title

    if "description" in data:
        task.description = (data["description"] or "").strip()

    if "status" in data:
        status = (data["status"] or "").strip()
        if status not in TaskStatus.ALL:
            errors["status"] = f"Status must be one of: {', '.join(TaskStatus.ALL)}."
        else:
            task.status = status

    if errors:
        return jsonify({"errors": errors}), 422

    db.session.commit()
    return jsonify({"message": "Task updated.", "task": task.to_dict()}), 200


@tasks_bp.delete("/api/tasks/<int:task_id>")
@login_required
def delete_task(current_user, task_id: int):
    task = _get_owned_task(task_id, current_user.id)
    if task is None:
        return jsonify({"message": "Task not found."}), 404

    db.session.delete(task)
    db.session.commit()
    return jsonify({"message": "Task deleted."}), 200


# ── Private helpers ───────────────────────────────────────────────────────────

def _get_owned_task(task_id: int, user_id: int) -> Task | None:
    """Return the task only if it belongs to *user_id*, else None."""
    return Task.query.filter_by(id=task_id, user_id=user_id).first()
