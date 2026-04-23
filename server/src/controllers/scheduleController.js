import Subject from "../models/Subject.js";
import Task from "../models/Task.js";
import Topic from "../models/Topic.js";
import { buildScheduleTasks } from "../utils/scheduleBuilder.js";

export const generateSchedule = async (req, res) => {
  const subjects = await Subject.find({ user: req.user._id }).sort({ examDate: 1 });

  if (!subjects.length) {
    return res.status(400).json({ message: "Create at least one subject before scheduling" });
  }

  const subjectIds = subjects.map((subject) => subject._id);
  const topics = await Topic.find({ subject: { $in: subjectIds } }).sort({ createdAt: 1 });

  if (!topics.length) {
    return res.status(400).json({ message: "Add topics before generating a schedule" });
  }

  const topicsBySubject = topics.reduce((map, topic) => {
    const key = String(topic.subject);
    const currentTopics = map.get(key) || [];
    currentTopics.push(topic);
    map.set(key, currentTopics);
    return map;
  }, new Map());

  const { tasks: generatedTasks, summary } = buildScheduleTasks({
    subjects,
    topicsBySubject,
    userId: req.user._id,
    dailyAvailableHours: req.user.dailyAvailableHours
  });

  await Task.deleteMany({ user: req.user._id });

  if (!generatedTasks.length) {
    return res.status(200).json({
      message: "No tasks generated. Check your topics and global daily available hours.",
      tasks: [],
      summary,
      dailyAvailableHours: req.user.dailyAvailableHours
    });
  }

  const savedTasks = await Task.insertMany(generatedTasks);
  const populatedTasks = await Task.find({ _id: { $in: savedTasks.map((task) => task._id) } })
    .populate("subject", "name examDate")
    .sort({ date: 1, createdAt: 1 });

  res.status(201).json({
    message: "Schedule generated successfully",
    dailyAvailableHours: req.user.dailyAvailableHours,
    tasks: populatedTasks,
    summary
  });
};
