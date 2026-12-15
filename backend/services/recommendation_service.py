import json
import os
from typing import Any

from dotenv import load_dotenv
from groq import Groq
from pydantic import ValidationError

from schemas.student import StudentData
from schemas.recommendation import (
    WellnessObservation,
    WellnessRecommendation,
    WellnessReport,
)

load_dotenv()


def fallback_report(data: StudentData, score: float) -> WellnessReport:
    observations = []
    recommendations = []

    if data.avg_daily_usage_hours >= 6:
        observations.append(
            WellnessObservation(
                factor="Digital habits",
                observation=f"You reported about {data.avg_daily_usage_hours:g} hours of daily platform use.",
                suggestion="Notice when and why you open apps, then try one planned screen-free period.",
            )
        )
        recommendations.append(
            WellnessRecommendation(
                category="Digital balance",
                title="Create a screen-time boundary",
                description="Experiment with a small, realistic change rather than trying to stop using social platforms.",
                action_steps=[
                    "Choose one screen-free block each day.",
                    "Turn off non-essential notifications.",
                    "Review your screen-time pattern after a week.",
                ],
            )
        )

    if data.physical_activity_hours < 0.5:
        observations.append(
            WellnessObservation(
                factor="Movement",
                observation="Your reported daily physical activity is under 30 minutes.",
                suggestion="If it is comfortable and practical, gradually add light movement.",
            )
        )
        recommendations.append(
            WellnessRecommendation(
                category="Physical activity",
                title="Add a little movement",
                description="Start with a manageable amount and build gradually.",
                action_steps=[
                    "Try a 10-minute walk.",
                    "Take a short movement break between study sessions.",
                    "Choose an activity you enjoy.",
                ],
            )
        )

    if data.sleep_hours_per_night < 7:
        observations.append(
            WellnessObservation(
                factor="Sleep",
                observation=f"You reported {data.sleep_hours_per_night:g} hours of sleep.",
                suggestion="Consider whether a more consistent sleep schedule is possible.",
            )
        )
        recommendations.append(
            WellnessRecommendation(
                category="Sleep",
                title="Support a steady sleep routine",
                description="A consistent wind-down routine may make it easier to protect sleep time.",
                action_steps=[
                    "Keep a similar bedtime and wake time when possible.",
                    "Reduce stimulating activities before bed.",
                    "Make your sleeping space comfortable.",
                ],
            )
        )

    if data.stress_level in {"High", "Very High"}:
        observations.append(
            WellnessObservation(
                factor="Self-reported stress",
                observation=f"You selected {data.stress_level.lower()} stress.",
                suggestion="Consider a brief calming activity and reaching out to someone you trust.",
            )
        )
        recommendations.append(
            WellnessRecommendation(
                category="Stress management",
                title="Make space to decompress",
                description="Use a short reset and consider support if stress feels persistent or hard to manage.",
                action_steps=[
                    "Try slow breathing for a few minutes.",
                    "Break one demanding task into smaller steps.",
                    "Talk with someone you trust.",
                ],
            )
        )

    if not observations:
        observations.append(
            WellnessObservation(
                factor="Your routine",
                observation="Your answers do not show an obvious single area to prioritize from these simple rules.",
                suggestion="Keep noticing which habits support your day and which feel difficult.",
            )
        )

    if not recommendations:
        recommendations.append(
            WellnessRecommendation(
                category="Everyday well-being",
                title="Keep a balanced routine",
                description="Maintain habits that feel supportive and make small adjustments when needed.",
                action_steps=[
                    "Keep a regular daily rhythm.",
                    "Make time for enjoyable activities.",
                    "Check in with yourself about stress and energy.",
                ],
            )
        )

    daily_plan = [
        "Morning: Start with a gentle activity and decide on one realistic priority.",
        "During the day: Take short breaks between focused tasks.",
        "Evening: Make time for an enjoyable offline activity.",
        "Before bed: Follow a calming wind-down routine.",
    ]

    return WellnessReport(
        predicted_mental_health_score=score,
        score_direction="A higher score reflects a more positive estimate from your answers.",
        score_interpretation=(
            "Your score is a rough guide based on your answers. It is not a diagnosis and cannot capture everything about how you feel."
        ),
        observations=observations,
        recommendations=recommendations,
        daily_plan=daily_plan,
        professional_support=(
            "If low mood, anxiety, stress, or changes in daily functioning persist or concern you, "
            "consider speaking with a qualified mental health professional. If you may be in immediate "
            "danger or might harm yourself, contact local emergency services or a crisis service now, "
            "and reach out to someone you trust."
        ),
        generated_by="fallback",
    )


def _student_context(data: StudentData, score: float) -> dict[str, Any]:
    return {
        "predicted_score": score,
        "score_range": "0-100",
        "score_direction": "A higher score reflects a more positive estimate from your answers.",
        "student_inputs": data.model_dump(),
    }


def generate_wellness_report(data: StudentData, score: float) -> WellnessReport:
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        return fallback_report(data, score)

    model_name = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
    client = Groq(api_key=api_key)

    system_prompt = """
You are Wellnest, a supportive general-wellness information assistant.
Create practical, non-judgmental wellness suggestions using the student's provided inputs and model score.

Safety and interpretation rules:
- The score is a rough guide, not a diagnosis, screening result, or clinical measurement.
- The score range is 0-100 and higher means better reported well-being, but do not invent clinical cutoffs or label the score as healthy/unhealthy.
- Do not diagnose, predict a disorder, or infer causes from correlations.
- Distinguish user-reported facts from your suggestions.
- Do not claim that a platform, usage level, stress answer, or other single feature caused the score.
- Do not shame the student or make extreme lifestyle recommendations.
- Make recommendations specific to the provided inputs, realistic, gradual, and actionable.
- Do not treat the absence of a risk factor as proof that the student is doing well.
- Do not provide medication advice.
- Include professional-support guidance if distress is persistent, worsening, or interfering with daily life.
- If the inputs indicate immediate self-harm or danger, which this dataset may not directly capture, do not imply that the score rules it out. Include urgent local emergency/crisis support guidance.
- Return valid JSON only, matching these keys:
  score_interpretation: string
  observations: array of {factor, observation, suggestion}
  recommendations: array of {category, title, description, action_steps: array of strings}
  daily_plan: array of strings
  professional_support: string
Keep the output concise, useful, and written directly to the student.
"""

    user_prompt = (
        "Create a personalized wellness report from this data. "
        "Do not invent additional personal details.\n"
        + json.dumps(_student_context(data, score), ensure_ascii=False)
    )

    try:
        completion = client.chat.completions.create(
            model=model_name,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=0.4,
            response_format={"type": "json_object"},
        )
        content = completion.choices[0].message.content
        if content is None:
            return fallback_report(data, score)
        parsed = json.loads(content)
        report = WellnessReport(
            predicted_mental_health_score=score,
            score_direction="A higher score reflects a more positive estimate from your answers.",
            score_interpretation=(
                "Your score is a rough guide based on your answers. It is not a diagnosis and cannot capture everything about how you feel."
            ),
            generated_by="groq_llm",
            **{key: value for key, value in parsed.items() if key != "score_interpretation"},
        )
        return report
    except (json.JSONDecodeError, ValidationError, IndexError, AttributeError):
        return fallback_report(data, score)
    except Exception as exc:
        raise RuntimeError(f"Recommendation service failed: {exc}") from exc
