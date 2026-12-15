from pathlib import Path
import joblib
import pandas as pd
from functools import lru_cache

from schemas.student import StudentData

BASE_DIR = Path(__file__).resolve().parents[1]
MODEL_PATH = BASE_DIR / "model" / "tuned_model.pkl"
MODEL_SCORE_MAX = 10.0
REPORT_SCORE_MAX = 100.0

TOP_COUNTRIES = {
    "Other",
    "India",
    "USA",
    "Canada",
    "Australia",
    "UK",
    "Germany",
    "Mexico",
    "Turkey",
    "France",
}


@lru_cache(maxsize=1)
def load_model():
    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Model file not found at {MODEL_PATH}. Place tuned_model.pkl in backend/model/."
        )
    return joblib.load(MODEL_PATH)


def predict_score(data: StudentData) -> float:
    model = load_model()
    country_group = data.country if data.country in TOP_COUNTRIES else "Other"

    input_row = pd.DataFrame(
        [
            {
                "Age": data.age,
                "Gender": data.gender,
                "Country": data.country,
                "Academic_Level": data.academic_level,
                "Most_Used_Platform": data.most_used_platform,
                "Purpose_Of_Use": data.purpose_of_use,
                "Avg_Daily_Usage_Hours": data.avg_daily_usage_hours,
                "Daily_Unlocks": data.daily_unlocks,
                "Study_Hours": data.study_hours,
                "Physical_Activity_Hours": data.physical_activity_hours,
                "Sleep_Hours_Per_Night": data.sleep_hours_per_night,
                "Stress_Level": data.stress_level,
                "Grouped_Country": country_group,
            }
        ]
    )

    # Both bundled models were trained on a 0-10 target. Convert that target
    # to the 0-100 scale used by the report before returning the score.
    prediction = float(model.predict(input_row)[0])
    normalized = prediction / MODEL_SCORE_MAX * REPORT_SCORE_MAX
    return round(max(0.0, min(REPORT_SCORE_MAX, normalized)), 2)
