import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import AppShell from "../components/AppShell";

const SubjectsPage = () => {
  const [subjects, setSubjects] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadSubjects = async () => {
      try {
        const response = await api.get("/subjects");
        setSubjects(response.data);
      } catch {
        setError("Failed to load subjects");
      }
    };

    loadSubjects();
  }, []);

  return (
    <AppShell title="Subjects" subtitle="Browse all subjects and open the full detail view for each.">
      {error ? <div className="banner error-banner">{error}</div> : null}
      <section className="wide-card stack">
        <div className="section-heading">
          <h3>Subject List</h3>
          <span>{subjects.length} item(s)</span>
        </div>
        <div className="subject-cards">
          {subjects.map((subject) => (
            <Link className="subject-card subject-link-card" key={subject._id} to={`/subjects/${subject._id}`}>
              <div className="section-heading">
                <h4>{subject.name}</h4>
                <span className="subject-select">Open</span>
              </div>
              <p className="subject-deadline">
                Exam: {new Date(subject.examDate).toLocaleDateString()}
              </p>
              <p className="subject-deadline">
                Daily allocated time: {subject.metrics?.allocatedDailyHours || 0} hrs
              </p>
            </Link>
          ))}
        </div>
      </section>
    </AppShell>
  );
};

export default SubjectsPage;
