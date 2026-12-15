from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from schemas.student import StudentData
from schemas.recommendation import WellnessReport
from services.prediction_service import predict_score
from services.recommendation_service import generate_wellness_report

app = FastAPI(
    title="Wellnest API",
    description="ML-powered wellness score prediction with personalized AI recommendations.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def greet():
    return {"message": "Welcome to Wellnest API", "docs": "/docs"}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/predict", response_model=WellnessReport)
def predict(data: StudentData):
    try:
        score = predict_score(data)
        return generate_wellness_report(data, score)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500, detail="The assessment could not be completed."
        ) from exc
