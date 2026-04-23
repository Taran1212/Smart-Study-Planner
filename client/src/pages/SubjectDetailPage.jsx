import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../api/client";
import AppShell from "../components/AppShell";

const SubjectDetailPage = () => {
  const { id } = useParams();
  const [subject, setSubject] = useState(null);
  const [topicsInput, setTopicsInput] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [focusMode, setFocusMode] = useState(false);

  const loadSubject = async () => {
    const response = await api.get(`/subjects/${id}`);
    setSubject(response.data);
  };

  useEffect(() => {
    loadSubject().catch(() => {
      setError("Failed to load subject");
    });
  }, [id]);

  const completedTopics = useMemo(
    () => subject?.topics?.filter((topic) => topic.completed).length || 0,
    [subject]
  );

  const getRecommendationStatus = (topic) => {
    if (topic.completed) return { label: "Completed", class: "success-banner" };
    
    const completedTopicNames = new Set(
      subject.topics.filter((t) => t.completed).map((t) => t.name.toLowerCase())
    );
    const dependenciesMet = (topic.dependsOn || []).every((dep) => completedTopicNames.has(dep.toLowerCase()));
    
    if (dependenciesMet) {
      return { label: "Highly Recommended", class: "mint" };
    }
    
    return { 
      label: "Ready (Prerequisites pending)", 
      class: "lilac" 
    };
  };

  const handleAddTopics = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");

    try {
      await api.post("/topics", { subjectId: id, topicsInput });
      setTopicsInput("");
      await loadSubject();
      setMessage("Topics added");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not add topics");
    }
  };

  const handleCompleteTopic = async (topicId) => {
    setMessage("");
    setError("");

    try {
      await api.patch(`/topics/${topicId}/complete`);
      await loadSubject();
      setMessage("Topic marked as completed");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not complete topic");
    }
  };

  return (
    <AppShell
      title={subject?.name || "Subject"}
      subtitle="Review priority, estimated time, completion status, and progress for this subject."
    >
      {(message || error) && (
        <div className={error ? "banner error-banner" : "banner success-banner"}>
          {error || message}
        </div>
      )}

      <section className="stats-grid">
        <article className="stat-card">
          <div className="stat-icon lilac">T</div>
          <div>
            <p>Total Topics</p>
            <strong>{subject?.topics?.length || 0}</strong>
          </div>
        </article>
        <article className="stat-card">
          <div className="stat-icon mint">C</div>
          <div>
            <p>Completed Topics</p>
            <strong>{completedTopics}</strong>
          </div>
        </article>
        <article className="stat-card">
          <div className="stat-icon peach">P</div>
          <div>
            <p>Progress</p>
            <strong>{subject?.progressPercent || 0}%</strong>
          </div>
        </article>
      </section>

      <section className="feature-grid">
        <form className="wide-card stack" onSubmit={handleAddTopics}>
          <div className="section-heading">
            <h3>Add Topics</h3>
            <span>Automatic priority scoring</span>
          </div>
          <textarea
            rows="6"
            placeholder="For loops, Variables, Syntax, Arrays"
            value={topicsInput}
            onChange={(event) => setTopicsInput(event.target.value)}
          />
          <button className="btn-primary" type="submit">
            Save Topics
          </button>
        </form>

        <section className="wide-card stack">
          <div className="section-heading">
            <h3>Subject Metrics</h3>
            <span>Live details</span>
          </div>
          <p className="muted">
            Exam date: {subject ? new Date(subject.examDate).toLocaleDateString() : "-"}
          </p>
          <p className="muted">Pending workload: {subject?.pendingWorkMinutes || 0} mins</p>
          <p className="muted">Total tasks: {subject?.tasks?.length || 0}</p>
        </section>
      </section>

      <section className="wide-card stack">
        <div className="section-heading">
          <h3>Topics</h3>
          <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
            {subject?.metrics?.isOverloaded && (
              <label className="toggle-container" style={{ margin: 0, fontSize: "0.9rem", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={focusMode}
                  onChange={(e) => setFocusMode(e.target.checked)}
                />
                Focus Mode (Must-Do Only)
              </label>
            )}
            <span className="muted">{subject?.topics?.length || 0} item(s)</span>
          </div>
        </div>
        
        {subject?.metrics?.isOverloaded && (
          <section className="recovery-strategy">
            <div className="section-heading">
              <h3 style={{ color: "#912018" }}>⚠️ Recovery Strategy</h3>
              <span className="at-risk-badge">Overloaded</span>
            </div>
            <p className="completable-estimate">
              Estimate: You can realistically complete approx <strong>{subject.metrics.realisticallyCompletablePercent}%</strong> of the syllabus before the exam.
            </p>
            
            <div className="strategy-grid">
              <div className="strategy-column">
                <h4><span className="category-badge category-must-do">🔴</span> Must-Do Topics</h4>
                <p className="muted" style={{ fontSize: "0.85rem" }}>Focus here first. These are high-priority, foundational, or prerequisites for other topics.</p>
                <div className="stack compact" style={{ marginTop: "1rem" }}>
                  {subject.topics.filter(t => t.category === "must-do" && !t.completed).slice(0, 5).map(t => (
                    <div key={t._id} style={{ fontSize: "0.9rem" }}>• {t.name}</div>
                  ))}
                </div>
              </div>
              <div className="strategy-column">
                <h4><span className="category-badge category-skippable">🟡</span> Can Skip Topics</h4>
                <p className="muted" style={{ fontSize: "0.85rem" }}>Non-critical topics that can be deprioritized if time runs out.</p>
                <div className="stack compact" style={{ marginTop: "1rem" }}>
                  {subject.topics.filter(t => t.category === "skippable" && !t.completed).slice(0, 5).map(t => (
                    <div key={t._id} style={{ fontSize: "0.9rem" }}>• {t.name}</div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {!subject?.topics?.length ? (
          <p className="muted">No topics added yet.</p>
        ) : (
          <>
            {!subject?.metrics?.isOverloaded && (
              <p className="muted" style={{ fontSize: "0.85rem", marginBottom: "0.5rem" }}>
                Follow this order for best results.
              </p>
            )}
            <div className="topic-grid">
              {subject.topics
                .filter((topic) =>
                  !focusMode ||
                  !subject?.metrics?.isOverloaded ||
                  topic.category === "must-do" ||
                  topic.completed
                )
                .map((topic) => {
                  const { label, class: statusClass } = getRecommendationStatus(topic);
                  const isOverloaded = subject?.metrics?.isOverloaded;
                  return (
                    <article
                      className={`topic-card ${
                        isOverloaded && topic.category === "skippable" && !topic.completed
                          ? "skippable-fade"
                          : ""
                      }`}
                      key={topic._id}
                    >
                      <div className="section-heading">
                        <div className="stack compact">
                          <strong>#{topic.recommendedOrder}. {topic.name}</strong>
                          {isOverloaded && topic.category && (
                            <span className={`category-badge category-${topic.category}`}>
                              {topic.category.replace("-", " ")}
                            </span>
                          )}
                        </div>
                        <span
                          className={statusClass}
                          style={{ padding: "0.2rem 0.5rem", borderRadius: "8px", fontSize: "0.8rem" }}
                        >
                          {label}
                        </span>
                      </div>
                      <div className="stack compact" style={{ fontSize: "0.9rem", marginTop: "0.5rem" }}>
                        <p>Priority Score: <strong>{topic.priorityScore}</strong></p>
                        <p>Time: {topic.estimatedTime} mins</p>
                        <p>
                          Prerequisites: {topic.dependsOn?.length ? topic.dependsOn.join(", ") : "None"}
                        </p>
                      </div>
                      {!topic.completed && (
                        <button
                          className="btn-secondary"
                          style={{ marginTop: "1rem" }}
                          onClick={() => handleCompleteTopic(topic._id)}
                        >
                          Mark Complete
                        </button>
                      )}
                    </article>
                  );
                })}
            </div>
          </>
        )}
      </section>
    </AppShell>
  );
};

export default SubjectDetailPage;
