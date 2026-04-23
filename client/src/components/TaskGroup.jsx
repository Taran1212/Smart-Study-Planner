const TaskGroup = ({ label, tasks, onStatusChange }) => {
  return (
    <section className="wide-card">
      <div className="section-heading">
        <h3>{label}</h3>
        <span>{tasks.length} task(s)</span>
      </div>

      {tasks.length === 0 ? (
        <p className="muted">No tasks for this day.</p>
      ) : (
        <div className="task-list">
          {tasks.map((task) => (
            <div className="task-item" key={task._id}>
              <div>
                <strong>{task.topic}</strong>
                <p>{task.subject?.name}</p>
              </div>
              <button
                className={task.status === "completed" ? "btn-secondary" : "btn-primary"}
                onClick={() =>
                  onStatusChange(
                    task._id,
                    task.status === "completed" ? "pending" : "completed"
                  )
                }
              >
                {task.status === "completed" ? "Completed" : "Mark Complete"}
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default TaskGroup;
