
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

    router = APIRouter(
        prefix="/api/emotions",
        tags=["Milestone 2 - Emotions"]
    )

    # --------------------------------------------------
    # SINGLE TEXT EMOTION ANALYSIS
    # --------------------------------------------------

    @router.post("/analyze")
    def analyze_emotion(
        payload: EmotionAnalyzeIn,
        db: Session = Depends(get_db),
        user=Depends(current_user),
    ):

        try:
            result = predict_emotions(payload.text)

        except ValueError as exc:
            raise HTTPException(
                status_code=422,
                detail=str(exc)
            )

        except RuntimeError as exc:
            raise HTTPException(
                status_code=503,
                detail=str(exc)
            )

        try:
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

            # Return complete prediction and database information
            return {
                "id": record.id,
                "original_text": record.original_text,

                "predicted_emotions": result["predicted_emotions"],

                # Backward compatibility
                "confidence_scores": result["confidence_scores"],

                # All six actual emotion probabilities
                "all_scores": result["all_scores"],

                # Confidence handling
                "confidence": result["confidence"],
                "is_low_confidence": result["is_low_confidence"],
                "confidence_threshold": result["confidence_threshold"],
                "uncertainty_message": result["uncertainty_message"],

                "model_name": record.model_name,
                "created_at": record.created_at,
            }

        except Exception:
            db.rollback()
            raise

    # --------------------------------------------------
    # CSV BATCH EMOTION ANALYSIS
    # --------------------------------------------------

    @router.post("/analyze/csv")
    async def analyze_emotion_csv(
        file: UploadFile = File(...),
        db: Session = Depends(get_db),
        user=Depends(current_user),
    ):

        if not file.filename or not file.filename.lower().endswith(".csv"):
            raise HTTPException(
                status_code=400,
                detail="Upload a CSV file."
            )

        content = await file.read()
        await file.close()

        if not content:
            raise HTTPException(
                status_code=400,
                detail="The CSV file is empty."
            )

        if len(content) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail="CSV must be 5 MB or smaller."
            )

        try:
            decoded = content.decode("utf-8-sig")
            reader = csv.DictReader(io.StringIO(decoded))

            if not reader.fieldnames or "text" not in reader.fieldnames:
                raise HTTPException(
                    status_code=400,
                    detail="CSV must contain a column named 'text'."
                )

            results = []

            for row_number, row in enumerate(reader, start=2):

                if len(results) >= MAX_CSV_ROWS:
                    break

                text_value = (row.get("text") or "").strip()

                if not text_value:
                    results.append({
                        "row_number": row_number,
                        "status": "error",
                        "message": "Empty text; skipped."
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
                "successful": sum(
                    item["status"] == "success" for item in results
                ),
                "failed": sum(
                    item["status"] == "error" for item in results
                ),
                "results": results,
            }

        except UnicodeDecodeError:
            db.rollback()
            raise HTTPException(
                status_code=400,
                detail="Could not decode CSV. Save it as UTF-8 and retry."
            )

        except csv.Error:
            db.rollback()
            raise HTTPException(
                status_code=400,
                detail="Invalid CSV format."
            )

        except Exception:
            db.rollback()
            raise

    # --------------------------------------------------
    # EMOTION ANALYSIS HISTORY
    # --------------------------------------------------

    @router.get("/history")
    def emotion_history(
        q: str = "",
        emotion: str = "",
        limit: int = 50,
        offset: int = 0,
        db: Session = Depends(get_db),
        user=Depends(required_user),
    ):

        query = db.query(EmotionAnalysis).filter(
            EmotionAnalysis.user_id == user.id
        )

        if q.strip():
            query = query.filter(
                EmotionAnalysis.original_text.ilike(
                    f"%{q.strip()}%"
                )
            )

        rows = (
            query
            .order_by(EmotionAnalysis.created_at.desc())
            .offset(max(0, offset))
            .limit(min(max(limit, 1), 200))
            .all()
        )

        if emotion.strip():
            wanted = emotion.strip().lower()

            rows = [
                row for row in rows
                if wanted in [
                    str(item).lower()
                    for item in (row.predicted_emotions or [])
                ]
            ]

        return rows

    # --------------------------------------------------
    # DELETE EMOTION HISTORY
    # --------------------------------------------------

    @router.delete("/history/{record_id}")
    def delete_emotion_history(
        record_id: int,
        db: Session = Depends(get_db),
        user=Depends(required_user),
    ):

        record = (
            db.query(EmotionAnalysis)
            .filter(
                EmotionAnalysis.id == record_id,
                EmotionAnalysis.user_id == user.id,
            )
            .first()
        )

        if not record:
            raise HTTPException(
                status_code=404,
                detail="Emotion history record not found."
            )

        db.delete(record)
        db.commit()

        return {
            "message": "Emotion history record deleted from the database.",
            "id": record_id,
        }

    # --------------------------------------------------
    # EMOTION MODEL INFORMATION
    # --------------------------------------------------

    @router.get("/model-info")
    def emotion_model_info():

        return {
            "model_directory": MODEL_DIR.name,
            "model_available": (MODEL_DIR / "config.json").exists(),
            "task": "single-label emotion classification",
        }

    return router