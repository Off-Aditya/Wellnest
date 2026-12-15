import { useMemo, useState } from "react";
import {
  Activity, ArrowRight, ArrowUpRight, Brain, Check, ChevronDown, Clock3,
  Heart, Leaf, LoaderCircle, Moon, RotateCcw, ShieldCheck, Smartphone,
  Sparkles, Sun, BookOpen, Footprints, AlertCircle
} from "lucide-react";
import { submitAssessment } from "./services/api";

const initialForm = {
  age: "22",
  gender: "Male",
  country: "India",
  academic_level: "Undergraduate",
  most_used_platform: "YouTube",
  purpose_of_use: "Education",
  avg_daily_usage_hours: "4",
  daily_unlocks: "35",
  study_hours: "5",
  physical_activity_hours: "0.5",
  sleep_hours_per_night: "7.5",
  stress_level: "Medium"
};

const platforms = [
  "Facebook", "LinkedIn", "Instagram", "Snapchat", "Twitter", "YouTube",
  "TikTok", "LINE", "KakaoTalk", "VKontakte", "WhatsApp", "WeChat"
];

function Field({ label, hint, children }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

function SelectField({ label, value, onChange, options }) {
  return (
    <Field label={label}>
      <div className="select-wrap">
        <select value={value} onChange={onChange}>
          {options.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
        <ChevronDown size={16} />
      </div>
    </Field>
  );
}

function NumberField({ label, value, onChange, min = 0, max, step = "1", hint }) {
  return (
    <Field label={label} hint={hint}>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={onChange}
        required
      />
    </Field>
  );
}

function ScoreRing({ score }) {
  const safeScore = Math.max(0, Math.min(100, Number(score) || 0));
  const displayedScore = Math.round(safeScore);
  const circumference = 2 * Math.PI * 48;
  const offset = circumference - (safeScore / 100) * circumference;

  return (
    <div className="score-ring">
      <svg viewBox="0 0 112 112" role="img" aria-label={`Score ${displayedScore} out of 100`}>
        <circle className="ring-track" cx="56" cy="56" r="48" />
        <circle
          className="ring-progress"
          cx="56"
          cy="56"
          r="48"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="score-value">
        <strong>{displayedScore}</strong>
        <span>out of 100</span>
      </div>
    </div>
  );
}

function Report({ report, onReset }) {
  return (
    <section className="report">
      <div className="report-top">
        <div>
          <div className="eyebrow"><Sparkles size={14} /> YOUR CHECK-IN SUMMARY</div>
          <h1>Your wellness, in focus.</h1>
          <p className="muted">A starting point for understanding your everyday habits.</p>
        </div>
        <button className="button button-quiet" onClick={onReset}><RotateCcw size={16} /> Start a new check-in</button>
      </div>

      <div className="score-card">
        <div className="score-copy">
          <span className="small-label">YOUR WELLNESS SNAPSHOT</span>
          <h2>{Math.round(report.predicted_mental_health_score)} <small>/ 100</small></h2>
          <p>{report.score_interpretation}</p>
          <div className="score-note"><ShieldCheck size={15} /> Higher scores point to a more positive picture.</div>
        </div>
        <ScoreRing score={report.predicted_mental_health_score} />
      </div>

      <div className="section-heading">
        <div><span className="eyebrow">A FEW THINGS YOU SHARED</span><h2>Things to notice</h2></div>
        <span className="count-pill">{report.observations.length} notes</span>
      </div>
      <div className="observation-grid">
        {report.observations.map((item, index) => (
          <article className="observation-card" key={`${item.factor}-${index}`}>
            <div className="card-icon"><Activity size={18} /></div>
            <h3>{item.factor}</h3>
            <p>{item.observation}</p>
            <div className="suggestion"><span>Worth trying</span>{item.suggestion}</div>
          </article>
        ))}
      </div>

      <div className="section-heading">
        <div><span className="eyebrow">SMALL, PRACTICAL STEPS</span><h2>Your recommendations</h2></div>
      </div>
      <div className="recommendation-list">
        {report.recommendations.map((item, index) => (
          <article className="recommendation-card" key={`${item.title}-${index}`}>
            <div className="recommendation-number">{String(index + 1).padStart(2, "0")}</div>
            <div className="recommendation-content">
              <span className="category">{item.category}</span>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              {item.action_steps?.length > 0 && (
                <ul className="action-list">
                  {item.action_steps.map((step, stepIndex) => (
                    <li key={stepIndex}><Check size={15} />{step}</li>
                  ))}
                </ul>
              )}
            </div>
            <ArrowUpRight className="recommendation-arrow" size={18} />
          </article>
        ))}
      </div>

      <div className="daily-card">
        <div className="daily-title"><div className="card-icon"><Sun size={18} /></div><div><span className="eyebrow">A GENTLE ROUTINE</span><h2>A simple daily plan</h2></div></div>
        <div className="daily-steps">
          {report.daily_plan.map((step, index) => (
            <div className="daily-step" key={index}><span>{String(index + 1).padStart(2, "0")}</span><p>{step}</p></div>
          ))}
        </div>
      </div>

      <div className="support-card">
        <div className="support-icon"><Heart size={19} /></div>
        <div><h3>When to reach out</h3><p>{report.professional_support}</p></div>
      </div>

      <p className="report-disclaimer">
        {report.generated_by === "groq_llm" ? "Some suggestions were written with AI and shaped by your answers." : "These are general suggestions based on your answers."}
        {" "}Wellnest shares general wellness ideas, not a diagnosis or medical advice. Your score is a rough guide and cannot capture everything about how you feel.
      </p>
    </section>
  );
}

export default function App() {
  const [form, setForm] = useState(initialForm);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const payload = useMemo(() => ({
    age: Number(form.age),
    gender: form.gender,
    country: form.country.trim(),
    academic_level: form.academic_level,
    most_used_platform: form.most_used_platform,
    purpose_of_use: form.purpose_of_use,
    avg_daily_usage_hours: Number(form.avg_daily_usage_hours),
    daily_unlocks: Number(form.daily_unlocks),
    study_hours: Number(form.study_hours),
    physical_activity_hours: Number(form.physical_activity_hours),
    sleep_hours_per_night: Number(form.sleep_hours_per_night),
    stress_level: form.stress_level
  }), [form]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await submitAssessment(payload);
      setReport(result);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err.message || "Unable to create your report. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function resetAssessment() {
    setReport(null);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark"><Leaf size={19} /></span>wellnest</a>
        <div className="topbar-right"><span className="privacy-note"><ShieldCheck size={15} /> Your answers help shape your report</span><span className="topbar-dot" /></div>
      </header>

      <div className="page-wrap">
        {!report ? (
          <>
            <section className="hero">
              <div className="hero-copy">
                <span className="eyebrow"><span className="eyebrow-dot" /> A MOMENT FOR YOURSELF</span>
                <h1>Understand your habits.<br /><em>Make room to feel better.</em></h1>
                <p>A thoughtful look at your everyday routine, with practical ideas to support your well-being. No labels, no judgment.</p>
                <div className="hero-points">
                  <span><Brain size={16} /> A thoughtful check-in</span>
                  <span><Sparkles size={16} /> Personal suggestions</span>
                </div>
              </div>
              <div className="hero-art" aria-hidden="true">
                <div className="sun-disc" />
                <div className="art-leaf leaf-one"><Leaf /></div>
                <div className="art-leaf leaf-two"><Leaf /></div>
                <div className="art-orbit orbit-one" />
                <div className="art-orbit orbit-two" />
                <div className="art-caption"><span>01 / 02</span><strong>A little check-in<br />can be a good start.</strong></div>
              </div>
            </section>

            <section className="form-intro">
              <div><span className="eyebrow">YOUR CHECK-IN</span><h2>Tell us about your routine</h2><p>Answer based on a typical day. It usually takes about 2–3 minutes.</p></div>
              <span className="required-note">All fields required</span>
            </section>

            <form className="assessment-form" onSubmit={handleSubmit}>
              <div className="form-section">
                <div className="form-section-heading"><span className="section-icon"><BookOpen size={18} /></span><div><h3>About you</h3><p>A little context helps us understand your routine.</p></div></div>
                <div className="form-grid">
                  <NumberField label="Age" value={form.age} onChange={update("age")} min={10} max={100} />
                  <SelectField label="Gender" value={form.gender} onChange={update("gender")} options={["Male", "Female"]} />
                  <Field label="Country"><input value={form.country} onChange={update("country")} maxLength={80} required placeholder="Enter your country" /></Field>
                  <SelectField label="Academic level" value={form.academic_level} onChange={update("academic_level")} options={["Undergraduate", "Graduate", "High School"]} />
                </div>
              </div>

              <div className="form-section">
                <div className="form-section-heading"><span className="section-icon"><Smartphone size={18} /></span><div><h3>Your digital habits</h3><p>How social platforms fit into your day.</p></div></div>
                <div className="form-grid">
                  <SelectField label="Most-used platform" value={form.most_used_platform} onChange={update("most_used_platform")} options={platforms} />
                  <SelectField label="Main purpose" value={form.purpose_of_use} onChange={update("purpose_of_use")} options={["Networking", "Education", "Entertainment", "News"]} />
                  <NumberField label="Average daily platform use" hint="Hours per day" value={form.avg_daily_usage_hours} onChange={update("avg_daily_usage_hours")} max={24} step="0.1" />
                  <NumberField label="Daily phone unlocks" hint="Number of times per day" value={form.daily_unlocks} onChange={update("daily_unlocks")} max={10000} />
                </div>
              </div>

              <div className="form-section">
                <div className="form-section-heading"><span className="section-icon"><Activity size={18} /></span><div><h3>Your everyday routine</h3><p>Think about an average day, not your best or worst one.</p></div></div>
                <div className="form-grid">
                  <NumberField label="Study hours" hint="Hours per day" value={form.study_hours} onChange={update("study_hours")} max={24} step="0.1" />
                  <NumberField label="Physical activity" hint="Hours per day" value={form.physical_activity_hours} onChange={update("physical_activity_hours")} max={24} step="0.1" />
                  <NumberField label="Sleep per night" hint="Hours per night" value={form.sleep_hours_per_night} onChange={update("sleep_hours_per_night")} max={24} step="0.1" />
                  <SelectField label="How would you describe your stress?" value={form.stress_level} onChange={update("stress_level")} options={["Low", "Medium", "High", "Very High"]} />
                </div>
              </div>

              {error && <div className="error-message"><AlertCircle size={17} />{error}</div>}
              <div className="form-footer">
                <p><ShieldCheck size={16} /> Your answers help us put this report together.</p>
                <button className="button button-primary" type="submit" disabled={loading}>
                  {loading ? <><LoaderCircle className="spin" size={17} /> Putting your report together</> : <>See my report <ArrowRight size={17} /></>}
                </button>
              </div>
            </form>
            <div className="bottom-disclaimer">Wellnest provides general wellness information, not a medical diagnosis or substitute for professional care.</div>
          </>
        ) : <Report report={report} onReset={resetAssessment} />}
      </div>
      <footer className="footer"><span>© 2026 Wellnest</span><span>Small steps. More mindful days.</span></footer>
    </main>
  );
}
