import { useEffect, useMemo, useState } from "react";
import api from "../api/client";
import AppShell from "../components/AppShell";
import TaskGroup from "../components/TaskGroup";

const groupTasksByDate = (tasks) =>
  tasks.reduce((groups, task) => {
    const key = new Date(task.date).toLocaleDateString("en-CA");
    if (!groups[key]) {
      groups[key] = [];
    }
    groups[key].push(task);
    return groups;
  }, {});

const TasksPage = () => {
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState("all");
  const [message, setMessage] = useState("");

  const loadTasks = async (currentFilter = filter) => {
    const query = currentFilter === "today" ? "?date=today" : "";
    const response = await api.get(`/tasks${query}`);
    setTasks(response.data);
  };

  useEffect(() => {
    loadTasks().catch(() => {
      setMessage("Failed to load tasks");
    });
  }, []);

  const groupedTasks = useMemo(() => groupTasksByDate(tasks), [tasks]);

  const handleStatusChange = async (taskId, status) => {
    await api.patch(`/tasks/${taskId}`, { status });
    await loadTasks();
  };

  const handleFilterChange = async (nextFilter) => {
    setFilter(nextFilter);
    await loadTasks(nextFilter);
  };

  return (
    <AppShell
      title="Tasks"
      subtitle="Review your date-wise study plan and mark completed work."
      actions={
        <div className="filter-row">
          <button
            className={filter === "all" ? "btn-primary" : "btn-secondary"}
            onClick={() => handleFilterChange("all")}
          >
            All Tasks
          </button>
          <button
            className={filter === "today" ? "btn-primary" : "btn-secondary"}
            onClick={() => handleFilterChange("today")}
          >
            Today
          </button>
        </div>
      }
    >
      {message ? <div className="banner error-banner">{message}</div> : null}
      {Object.keys(groupedTasks).length === 0 ? (
        <section className="wide-card">
          <p className="muted">No tasks available for this filter.</p>
        </section>
      ) : (
        Object.entries(groupedTasks).map(([date, dayTasks]) => (
          <TaskGroup
            key={date}
            label={new Date(date).toDateString()}
            tasks={dayTasks}
            onStatusChange={handleStatusChange}
          />
        ))
      )}
    </AppShell>
  );
};

export default TasksPage;
