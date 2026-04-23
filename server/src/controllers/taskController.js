import Subject from "../models/Subject.js";
import Task from "../models/Task.js";
import Topic from "../models/Topic.js";

const getTodayRange = () => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
};

export const getTasks = async (req, res) => {
  const query = { user: req.user._id };

  if (req.query.date) {
    if (req.query.date === "today") {
      const { start, end } = getTodayRange();
      query.date = { $gte: start, $lt: end };
    } else {
      const requestedDate = new Date(req.query.date);
      requestedDate.setHours(0, 0, 0, 0);
      const nextDate = new Date(requestedDate);
      nextDate.setDate(nextDate.getDate() + 1);
      query.date = { $gte: requestedDate, $lt: nextDate };
    }
  }

  const tasks = await Task.find(query)
    .populate("subject", "name examDate")
    .sort({ date: 1, createdAt: 1 });

  res.json(tasks);
};

export const updateTaskStatus = async (req, res) => {
  const { status } = req.body;

  if (!["pending", "completed"].includes(status)) {
    return res.status(400).json({ message: "Status must be pending or completed" });
  }

  const task = await Task.findOne({ _id: req.params.id, user: req.user._id }).populate("subject");

  if (!task) {
    return res.status(404).json({ message: "Task not found" });
  }

  const subject = await Subject.findOne({ _id: task.subject._id, user: req.user._id });

  if (!subject) {
    return res.status(403).json({ message: "Not allowed to update this task" });
  }

  task.status = status;
  await task.save();

  const topic = await Topic.findOne({ subject: task.subject._id, name: task.topic });
  if (topic && topic.completed !== (status === "completed")) {
    if (status === "completed") {
      const pointsEarned = Math.round((topic.priorityScore * 5) + (topic.estimatedTime / 2));
      const user = await User.findById(req.user._id);
      user.points = (user.points || 0) + pointsEarned;
      user.weeklyPoints = (user.weeklyPoints || 0) + pointsEarned;
      await user.save();
    }
    
    topic.completed = (status === "completed");
    await topic.save();
  }

  res.json(task);
};
