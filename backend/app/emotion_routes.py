
import csv
import io

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    UploadFile,
)
from sqlalchemy.orm import Session

from .database import get_db
from .emotion_db_models import EmotionAnalysis
from .emotion_schemas import EmotionAnalyzeIn
from .emotion_model import predict_emotions, MODEL_DIR


MAX_FILE_SIZE = 5 * 1024 * 1024
MAX_CSV_ROWS = 1000


def build_emotion_router(current_user, required_user):
    router = APIRouter(prefix="/api/emotions", tags=["Milestone 2 - Emotions"])

    @router.post("/analyze")
    def analyze_emotion(
        payload: EmotionAnalyzeIn,
        db: Session = Depends(get_db),
        user=Depends(current_user),
    ):
        try:
            result = predict_emotions(payload.text)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc))
        except RuntimeError as exc:
            raise HTTPException(status_code=503, detail=str(exc))

        record = EmotionAnalysis(
            user_id=user.id if user else None,
            original_text=payload.text.strip(),
            predicted_emotions=result["predicted_emotions"],
            confidence_scores=result["confidence_scores"],
            model_name=MODEL_DIR.name,
        )

        db.add(record)
        db.commit()
        db.refresh(record)
        return record

    @router.post("/analyze/csv")
    async def analyze_emotion_csv(
        file: UploadFile = File(...),
        db: Session = Depends(get_db),
        user=Depends(current_user),
    ):
        if not file.filename or not file.filename.lower().endswith(".csv"):
            raise HTTPException(status_code=400, detail="Upload a CSV file.")

        content = await file.read()
        await file.close()

        if not content:
            raise HTTPException(status_code=400, detail="The CSV file is empty.")

        if len(content) > MAX_FILE_SIZE:
            raise HTTPException(status_code=413, detail="CSV must be 5 MB or smaller.")

        try:
            decoded = content.decode("utf-8-sig")
            reader = csv.DictReader(io.StringIO(decoded))

            if not reader.fieldnames or "text" not in reader.fieldnames:
                raise HTTPException(
                    status_code=400,
                    detail="CSV must contain a column named 'text'.",
                )

            results = []
            records = []

            for row_number, row in enumerate(reader, start=2):
                if len(results) >= MAX_CSV_ROWS:
                    break

                text_value = (row.get("text") or "").strip()

                if not text_value:
                    results.append({
                        "row_number": row_number,
                        "status": "error",
                        "message": "Empty text; skipped.",
                    })
                    continue

                try:
                    result = predict_emotions(text_value)
                    record = EmotionAnalysis(
                        user_id=user.id if user else None,
                        original_text=text_value,
                        predicted_emotions=result["predicted_emotions"],
                        confidence_scores=result["confidence_scores"],
                        model_name=MODEL_DIR.name,
                    )
                    db.add(record)
                    records.append(record)

                    results.append({
                        "row_number": row_number,
                        "text": text_value,
                        "status": "success",
                        **result,
                    })

                except (ValueError, RuntimeError) as exc:
                    results.append({
                        "row_number": row_number,
                        "text": text_value,
                        "status": "error",
                        "message": str(exc),
                    })

            db.commit()

            return {
                "filename": file.filename,
                "total_rows": len(results),
                "successful": sum(r["status"] == "success" for r in results),
                "failed": sum(r["status"] == "error" for r in results),
                "results": results,
            }

        except UnicodeDecodeError:
            db.rollback()
            raise HTTPException(
                status_code=400,
                detail="Could not decode CSV. Save it as UTF-8 and retry.",
            )
        except csv.Error:
            db.rollback()
            raise HTTPException(status_code=400, detail="Invalid CSV format.")
        except Exception:
            db.rollback()
            raise

    @router.get("/history")
    def emotion_history(
        db: Session = Depends(get_db),
        user=Depends(required_user),
    ):
        return (
            db.query(EmotionAnalysis)
            .filter(EmotionAnalysis.user_id == user.id)
            .order_by(EmotionAnalysis.created_at.desc())
            .limit(50)
            .all()
        )

    @router.get("/model-info")
    def emotion_model_info():
        return {
            "model_directory": MODEL_DIR.name,
            "model_available": (MODEL_DIR / "config.json").exists(),
            "task": "multi-label emotion classification",
        }

    return router
