from datetime import datetime, timedelta
import os
import secrets
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from .database import get_db
from . import models
from .emotion_db_models import EmotionAnalysis
from .recommendation_db_models import Recommendation
from .audit_db_models import AuditLog
from .api_monitoring import get_metrics
from .security import hash_password

def build_admin_router(required_admin):
    router = APIRouter(prefix="/api/admin", tags=["Admin Dashboard"])

    @router.post("/register", status_code=201)
    def register_admin(payload: dict, db: Session = Depends(get_db)):
        """Public admin registration protected by a server-side setup key."""
        expected_key = os.getenv("ADMIN_SETUP_KEY", "").strip()
        supplied_key = str(payload.get("setup_key", ""))
        if not expected_key:
            raise HTTPException(status_code=503, detail="Admin registration is not configured. Set ADMIN_SETUP_KEY in the backend .env file.")
        if not secrets.compare_digest(supplied_key, expected_key):
            raise HTTPException(status_code=403, detail="Invalid administrator setup key.")

        name = str(payload.get("name", "")).strip()
        email = str(payload.get("email", "")).strip().lower()
        password = str(payload.get("password", ""))
        if len(name) < 2 or "@" not in email or len(password) < 6:
            raise HTTPException(status_code=400, detail="Enter a valid name and email, and a password of at least 6 characters.")
        if db.query(models.User).filter(func.lower(models.User.email) == email).first():
            raise HTTPException(status_code=409, detail="An account with this email already exists.")

        user = models.User(name=name, email=email, password_hash=hash_password(password), is_admin=True)
        db.add(user)
        try:
            db.flush()
            db.add(AuditLog(user_id=user.id, username=user.email, action="admin_registered", resource="admin_registration"))
            db.commit()
            db.refresh(user)
        except Exception:
            db.rollback()
            raise
        return {"message": "Administrator account created successfully. You can now sign in.", "user": {"id": user.id, "name": user.name, "email": user.email, "is_admin": True}}

    @router.get("/overview")
    def overview(db: Session = Depends(get_db), admin=Depends(required_admin)):
        now = datetime.utcnow()
        # Record administrator access to the platform overview.
        db.add(AuditLog(user_id=admin.id, username=admin.email, action="admin_dashboard_view", resource="admin_overview"))
        db.commit()
        cutoff = now - timedelta(days=30)
        total_users = db.query(func.count(models.User.id)).scalar() or 0
        active_users = db.query(func.count(models.User.id)).filter(models.User.last_seen_at >= cutoff).scalar() or 0
        sentiment_total = db.query(func.count(models.Analysis.id)).scalar() or 0
        emotion_total = db.query(func.count(EmotionAnalysis.id)).scalar() or 0
        total_analyses = sentiment_total + emotion_total
        rec_total = db.query(func.count(Recommendation.id)).scalar() or 0
        accepted = db.query(func.count(Recommendation.id)).filter(Recommendation.feedback == "accepted").scalar() or 0
        rejected = db.query(func.count(Recommendation.id)).filter(Recommendation.feedback == "rejected").scalar() or 0
        responded = accepted + rejected
        emotion_rows = db.query(EmotionAnalysis.predicted_emotions, EmotionAnalysis.created_at).order_by(EmotionAnalysis.created_at.desc()).limit(5000).all()
        emotion_counts = {}
        daily = {}
        for labels, created in emotion_rows:
            for label in (labels or []):
                emotion_counts[label] = emotion_counts.get(label, 0) + 1
            day = created.date().isoformat() if created else "Unknown"
            daily[day] = daily.get(day, 0) + 1
        rec_rows = db.query(Recommendation).order_by(Recommendation.created_at.desc()).limit(20).all()
        journal_rows = db.query(models.Analysis).order_by(models.Analysis.created_at.desc()).limit(10).all()
        emotion_journal_rows = db.query(EmotionAnalysis).order_by(EmotionAnalysis.created_at.desc()).limit(10).all()
        journals = ([{"id": x.id, "user_id": x.user_id, "text": x.original_text[:180], "kind": "sentiment", "created_at": x.created_at.isoformat() if x.created_at else None} for x in journal_rows] + [{"id": x.id, "user_id": x.user_id, "text": x.original_text[:180], "kind": "emotion", "created_at": x.created_at.isoformat() if x.created_at else None} for x in emotion_journal_rows])
        journals.sort(key=lambda x: x["created_at"] or "", reverse=True)
        audits = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(20).all()
        return {
            "generated_at": now.isoformat(), "active_user_window_days": 30,
            "users": {"total": total_users, "active_30_days": active_users},
            "analyses": {"total": total_analyses, "sentiment": sentiment_total, "emotion": emotion_total},
            "recommendations": {"total": rec_total, "accepted": accepted, "rejected": rejected, "pending": rec_total - responded, "acceptance_rate_percent": round(accepted * 100 / responded, 2) if responded else 0},
            "emotion_distribution": [{"emotion": k, "count": v} for k, v in sorted(emotion_counts.items(), key=lambda x: x[1], reverse=True)],
            "daily_emotion_analysis": [{"date": k, "count": v} for k, v in sorted(daily.items())],
            "recent_journals": journals[:10],
            "recommendation_history": [{"id": r.id, "user_id": r.user_id, "emotion": r.emotion, "title": r.title, "feedback": r.feedback, "created_at": r.created_at.isoformat() if r.created_at else None} for r in rec_rows],
            "feedback_summary": {"accepted": accepted, "rejected": rejected, "pending": rec_total - responded},
            "audit_trails": [{"id": a.id, "user_id": a.user_id, "username": a.username, "action": a.action, "resource": a.resource, "created_at": a.created_at.isoformat() if a.created_at else None} for a in audits],
            "api_performance": get_metrics()
        }

    @router.get("/users")
    def users(db: Session = Depends(get_db), admin=Depends(required_admin)):
        cutoff = datetime.utcnow() - timedelta(days=30)
        rows = db.query(models.User).order_by(models.User.created_at.desc()).limit(500).all()
        return [{"id": u.id, "name": u.name, "email": u.email, "created_at": u.created_at.isoformat() if u.created_at else None, "last_seen_at": u.last_seen_at.isoformat() if u.last_seen_at else None, "active_30_days": bool(u.last_seen_at and u.last_seen_at >= cutoff), "is_admin": bool(u.is_admin)} for u in rows]

    return router
