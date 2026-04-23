import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import AppShell from "../components/AppShell";
import { useAuth } from "../context/AuthContext";

const DashboardPage = () => {
  const { user, updateDailyAvailability } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [scheduleSummary, setScheduleSummary] = useState([]);
  const [subjectForm, setSubjectForm] = useState({ name: "", examDate: "" });
  const [settingsHours, setSettingsHours] = useState(user?.dailyAvailableHours || 2);
  const [leaderboard, setLeaderboard] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const allRecommendedTopics = useMemo(() => {
    return subjects
      .flatMap((subject) =>
        (subject.nextRecommendedTopics || []).map((t) => ({ ...t, subjectName: subject.name }))
      )
      .sort((a, b) => b.priorityScore - a.priorityScore)
      .slice(0, 4);
  }, [subjects]);

  const totalProgress = useMemo(() => {
    if (!subjects.length) {
      return 0;
    }

    return Math.round(
      subjects.reduce((sum, subject) => sum + (subject.metrics?.progressPercent || 0), 0) /
        subjects.length
    );
  }, [subjects]);

  const loadSubjects = async () => {
    const response = await api.get("/subjects");
    setSubjects(response.data);
  };

  const loadLeaderboard = async () => {
    const response = await api.get("/social/leaderboard");
    setLeaderboard(response.data);
  };

  useEffect(() => {
    loadSubjects().catch(() => {
      setError("Failed to load subjects");
    });
    loadLeaderboard().catch(() => {
      setError("Failed to load leaderboard");
    });
  }, []);

  useEffect(() => {
    setSettingsHours(user?.dailyAvailableHours || 2);
  }, [user?.dailyAvailableHours]);

  const handleAddSubject = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      await api.post("/subjects", subjectForm);
      setSubjectForm({ name: "", examDate: "" });
      await loadSubjects();
      setSuccess("Subject added");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not add subject");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateHours = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    try {
      await updateDailyAvailability(Number(settingsHours));
      await loadSubjects();
      setSuccess("Global daily study time updated");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update daily study time");
    }
  };

  const handleGenerateSchedule = async () => {
    setError("");
    setSuccess("");

    try {
      const response = await api.post("/schedule");
      setScheduleSummary(response.data.summary || []);
      await loadSubjects();
      setSuccess("Schedule generated successfully");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not generate schedule");
    }
  };

  const handleCompleteTopic = async (topicId) => {
    setError("");
    setSuccess("");

    try {
      await api.patch(`/topics/${topicId}/complete`);
      await loadSubjects();
      setSuccess("Topic marked as completed");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not complete topic");
    }
  };

  const handleDeleteSubject = async (subjectId) => {
    setError("");
    setSuccess("");

    try {
      await api.delete(`/subjects/${subjectId}`);
      await loadSubjects();
      setScheduleSummary((current) => current.filter((item) => item.subjectId !== subjectId));
      setSuccess("Subject deleted");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not delete subject");
    }
  };

  return (
    <AppShell
      title={
        <>
          Hello, <span className="accent-text">{user?.name}</span>
        </>
      }
      subtitle="Set your global daily study time once, then let the planner distribute it automatically."
      actions={<button className="btn-primary" onClick={handleGenerateSchedule}>Generate Study Plan</button>}
    >
      {(error || success) && (
        <div className={error ? "banner error-banner" : "banner success-banner"}>
          {error || success}
        </div>
      )}

      <section className="stats-grid">
        <article className="stat-card">
          <div className="stat-icon lilac">S</div>
          <div>
            <p>Total Subjects</p>
            <strong>{subjects.length}</strong>
          </div>
        </article>
        <article className="stat-card">
          <div className="stat-icon mint">T</div>
          <div>
            <p>Daily Available Time</p>
            <strong>{user?.dailyAvailableHours || 0} hrs</strong>
          </div>
        </article>
        <article className="stat-card">
          <div className="stat-icon peach">P</div>
          <div>
            <p>Average Progress</p>
            <strong>{totalProgress}%</strong>
          </div>
        </article>
        <article className="stat-card">
          <div className="stat-icon lilac">L</div>
          <div>
            <p>Weekly Rank</p>
            <strong>
              #{leaderboard.findIndex((u) => u.username === user?.username) + 1 || "N/A"}
            </strong>
          </div>
        </article>
      </section>

      <section className="feature-grid">
        <section className="wide-card stack">
          <div className="section-heading">
            <h3>Leaderboard Preview</h3>
            <Link to="/social" className="accent-text">View All</Link>
          </div>
          <div className="task-list">
            {leaderboard.slice(0, 3).map((u, index) => (
              <div key={u._id} className="task-item" style={{ padding: "0.5rem" }}>
                <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                  <strong>#{index + 1}</strong>
                  <span>{u.username}</span>
                </div>
                <strong>{u.weeklyPoints} pts</strong>
              </div>
            ))}
          </div>
        </section>

        <form className="wide-card stack" onSubmit={handleUpdateHours}>
          <div className="section-heading">
            <h3>Global Daily Study Time</h3>
            <span>User setting</span>
          </div>
          <label>
            Daily available hours
            <input
              type="number"
              min="0.5"
              step="0.5"
              value={settingsHours}
              onChange={(event) => setSettingsHours(event.target.value)}
            />
          </label>
          <button className="btn-primary" type="submit">
            Save Daily Time
          </button>
        </form>

        <form className="wide-card stack" onSubmit={handleAddSubject}>
          <div className="section-heading">
            <h3>Add Subject</h3>
            <span>Exam-aware planning</span>
          </div>
          <label>
            Subject name
            <input
              value={subjectForm.name}
              onChange={(event) =>
                setSubjectForm((current) => ({ ...current, name: event.target.value }))
              }
              placeholder="Operating Systems"
            />
          </label>
          <label>
            Exam date
            <input
              type="date"
              value={subjectForm.examDate}
              onChange={(event) =>
                setSubjectForm((current) => ({ ...current, examDate: event.target.value }))
              }
            />
          </label>
          <button className="btn-primary" type="submit" disabled={submitting}>
            {submitting ? "Saving..." : "Add Subject"}
          </button>
        </form>
      </section>

      <section className="wide-card stack">
        <div className="section-heading">
          <h3>Next Recommended Topics</h3>
          <span className="accent-text">Smart ordering based on priority & dependencies</span>
        </div>
        {!allRecommendedTopics.length ? (
          <p className="muted">No topics left to study! Great job.</p>
        ) : (
          <div className="topic-grid">
            {allRecommendedTopics.map((topic) => (
              <div className="recommended-topic" key={topic._id}>
                <div>
                  <p className="eyebrow">{topic.subjectName}</p>
                  <span>#{topic.recommendedOrder}. {topic.name}</span>
                  <p className="subject-deadline">
                    Rec. Score: {topic.finalScore} • {topic.estimatedTime} mins
                  </p>
                </div>
                <button className="btn-secondary" onClick={() => handleCompleteTopic(topic._id)}>
                  Mark Done
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="wide-card stack">
        <div className="section-heading">
          <h3>Subjects</h3>
          <span>{subjects.length} item(s)</span>
        </div>
        <div className="subject-cards">
          {subjects.length === 0 ? (
            <p className="muted">Add a subject to begin.</p>
          ) : (
            subjects.map((subject) => (
              <article className={`subject-card ${subject.metrics?.isOverloaded ? "overloaded-card" : ""}`} key={subject._id}>
                <div className="section-heading">
                  <div className="stack compact">
                    <h4>{subject.name}</h4>
                    {subject.metrics?.isOverloaded && (
                      <span className="at-risk-badge">⚠️ At Risk</span>
                    )}
                  </div>
                  <Link className="subject-select" to={`/subjects/${subject._id}`}>
                    Open
                  </Link>
                </div>
                {subject.metrics?.isOverloaded && (
                  <p className="error-text" style={{ fontSize: "0.85rem", fontWeight: 700, margin: "0.5rem 0" }}>
                    Not enough time to complete full syllabus.
                  </p>
                )}
                <p className="subject-deadline">
                  Exam: {new Date(subject.examDate).toLocaleDateString()}
                </p>
                <p className="subject-deadline">
                  Daily allocated time: {subject.metrics?.allocatedDailyHours || 0} hrs
                </p>
                <p className="subject-deadline">
                  Pending workload: {subject.metrics?.totalWorkloadMinutes || 0} mins
                </p>
                <div className="stack compact">
                  <strong>Ready Topics</strong>
                  {(subject.nextRecommendedTopics || []).length === 0 ? (
                    <p className="muted">None ready.</p>
                  ) : (
                    subject.nextRecommendedTopics.map((topic) => (
                      <div key={topic._id} style={{ fontSize: "0.9rem", color: "var(--muted)" }}>
                        • {topic.name}
                      </div>
                    ))
                  )}
                </div>
                <div className="progress-track tiny-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${subject.metrics?.progressPercent || 0}%` }}
                  />
                </div>
                <div className="subject-footer">
                  <span>{subject.metrics?.progressPercent || 0}% complete</span>
                  <button className="danger-link" onClick={() => handleDeleteSubject(subject._id)}>
                    Delete
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      <section className="wide-card stack">
        <div className="section-heading">
          <h3>Schedule Summary</h3>
          <span>{scheduleSummary.length} item(s)</span>
        </div>
        {scheduleSummary.length === 0 ? (
          <p className="muted">Generate a schedule to see workload distribution and recovery mode.</p>
        ) : (
          <div className="summary-grid">
            {scheduleSummary.map((item) => (
              <article className="summary-card" key={item.subjectId}>
                <strong>{item.subjectName}</strong>
                <p>Total required time: {item.totalRequiredTime} mins</p>
                <p>Total available time: {item.totalAvailableTime} mins</p>
                <p>Scheduled topics: {item.scheduledTopics}</p>
                <p>Skipped topics: {item.skippedTopics}</p>
                {item.recoveryMode && <p className="error-text">Recovery mode: Active</p>}
                {item.message && <p className="error-text"><strong>{item.message}</strong></p>}
              </article>
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
};

export default DashboardPage;
