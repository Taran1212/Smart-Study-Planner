import Subject from "../models/Subject.js";
import Task from "../models/Task.js";
import Topic from "../models/Topic.js";
import { buildSubjectInsights } from "../utils/subjectScoring.js";
import { getRecommendedTopics, classifyTopics } from "../utils/topicRecommendations.js";

const buildTopicsBySubject = (topics) =>
  topics.reduce((map, topic) => {
    const key = String(topic.subject);
    const current = map.get(key) || [];
    current.push(topic);
    map.set(key, current);
    return map;
  }, new Map());

export const createSubject = async (req, res) => {
  const { name, examDate } = req.body;

  if (!name || !examDate) {
    return res.status(400).json({ message: "Name and exam date are required" });
  }

  if (new Date(examDate) < new Date(new Date().setHours(0, 0, 0, 0))) {
    return res.status(400).json({ message: "Exam date cannot be in the past" });
  }

  const subject = await Subject.create({
    name,
    examDate,
    user: req.user._id
  });

  return res.status(201).json(subject);
};


export const getSubjects = async (req, res) => {
  const subjects = await Subject.find({ user: req.user._id }).sort({ examDate: 1 });
  const topics = await Topic.find({ subject: { $in: subjects.map((subject) => subject._id) } });
  const topicsBySubject = buildTopicsBySubject(topics);
  const insights = buildSubjectInsights({
    subjects,
    topicsBySubject,
    dailyAvailableHours: req.user.dailyAvailableHours
  });
  const insightMap = new Map(insights.map((item) => [item.subjectId, item]));

  res.json(
    subjects.map((subject) => {
      const subjectTopics = topicsBySubject.get(String(subject._id)) || [];
      const recommendedPending = getRecommendedTopics(subjectTopics, null);
      const completedTopicsPlain = subjectTopics
        .filter((t) => t.completed)
        .map((t) => (t.toObject ? t.toObject() : t));
      const allTopicsOrdered = [...recommendedPending, ...completedTopicsPlain];
      const classifiedTopics = classifyTopics(allTopicsOrdered, subjectTopics);

      return {
        ...subject.toObject(),
        metrics: insightMap.get(String(subject._id)) || null,
        nextRecommendedTopics: classifiedTopics.filter((t) => !t.completed).slice(0, 4),
        topics: classifiedTopics
      };
    })
  );
};

export const getSubjectById = async (req, res) => {
  const subject = await Subject.findOne({ _id: req.params.id, user: req.user._id });

  if (!subject) {
    return res.status(404).json({ message: "Subject not found" });
  }

  const topics = await Topic.find({ subject: subject._id });
  const recommendedPending = getRecommendedTopics(topics, null);
  const completedTopicsPlain = topics
    .filter((t) => t.completed)
    .map((t) => (t.toObject ? t.toObject() : t));
  const allTopicsOrdered = [...recommendedPending, ...completedTopicsPlain];
  const classifiedTopics = classifyTopics(allTopicsOrdered, topics);

  const topicsBySubject = new Map([[String(subject._id), topics]]);
  const insights = buildSubjectInsights({
    subjects: [subject],
    topicsBySubject,
    dailyAvailableHours: req.user.dailyAvailableHours
  });
  const metrics = insights[0] || null;

  const completedCount = topics.filter((topic) => topic.completed).length;
  const progressPercent = topics.length ? Math.round((completedCount / topics.length) * 100) : 0;
  const pendingWorkMinutes = topics
    .filter((topic) => !topic.completed)
    .reduce((sum, topic) => sum + topic.estimatedTime, 0);
  const tasks = await Task.find({ user: req.user._id, subject: subject._id }).sort({
    date: 1,
    createdAt: 1
  });

  res.json({
    ...subject.toObject(),
    progressPercent,
    pendingWorkMinutes,
    metrics,
    topics: classifiedTopics,
    tasks,
    nextRecommendedTopics: classifiedTopics.filter((t) => !t.completed).slice(0, 4)
  });
};

export const deleteSubject = async (req, res) => {
  const subject = await Subject.findOne({ _id: req.params.id, user: req.user._id });

  if (!subject) {
    return res.status(404).json({ message: "Subject not found" });
  }

  await Topic.deleteMany({ subject: subject._id });
  await Task.deleteMany({ subject: subject._id, user: req.user._id });
  await subject.deleteOne();

  return res.json({ message: "Subject deleted" });
};
