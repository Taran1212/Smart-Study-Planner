import Subject from "../models/Subject.js";
import Task from "../models/Task.js";
import Topic from "../models/Topic.js";
import User from "../models/User.js";
import { cleanTopicName, getPriorityMetadata } from "../utils/topicPriority.js";
import { getRecommendedTopics } from "../utils/topicRecommendations.js";

const parseTopicsInput = (rawInput) =>
  [
    ...new Map(
      rawInput
        .split(/[\n,]+/)
        .map((item) => cleanTopicName(item))
        .filter(Boolean)
        .map((topic) => [topic.toLowerCase(), topic])
    ).values()
  ];

export const addTopics = async (req, res) => {
  const { subjectId, topicsInput } = req.body;

  if (!subjectId || !topicsInput) {
    return res.status(400).json({ message: "subjectId and topicsInput are required" });
  }

  const subject = await Subject.findOne({ _id: subjectId, user: req.user._id });

  if (!subject) {
    return res.status(404).json({ message: "Subject not found" });
  }

  const topicNames = parseTopicsInput(topicsInput);

  if (!topicNames.length) {
    return res.status(400).json({ message: "No valid topics found in input" });
  }

  const existingTopics = await Topic.find({ subject: subject._id }).select("name");
  const existingNames = new Set(existingTopics.map((topic) => topic.name.toLowerCase()));
  const uniqueTopicNames = topicNames.filter((name) => !existingNames.has(name.toLowerCase()));

  if (!uniqueTopicNames.length) {
    return res.status(400).json({ message: "All provided topics already exist for this subject" });
  }

  const metadata = await getPriorityMetadata(uniqueTopicNames);

  const topics = await Topic.insertMany(
    metadata.map((item) => ({
      name: item.topic,
      subject: subject._id,
      completed: false,
      priorityScore: item.priorityScore,
      learningStage: item.learningStage,
      estimatedTime: item.estimatedTime,
      dependsOn: item.dependsOn || []
    }))
  );

  return res.status(201).json({
    message: "Topics added successfully",
    count: topics.length,
    topics,
    metadata
  });
};

export const getTopicsBySubject = async (req, res) => {
  const subject = await Subject.findOne({ _id: req.params.subjectId, user: req.user._id });

  if (!subject) {
    return res.status(404).json({ message: "Subject not found" });
  }

  const topics = await Topic.find({ subject: subject._id });
  const recommendedTopics = getRecommendedTopics(topics, null);
  res.json(recommendedTopics);
};

export const completeTopic = async (req, res) => {
  const topic = await Topic.findById(req.params.id).populate("subject");

  if (!topic) {
    return res.status(404).json({ message: "Topic not found" });
  }

  const subject = await Subject.findOne({ _id: topic.subject._id, user: req.user._id });

  if (!subject) {
    return res.status(403).json({ message: "Not allowed to update this topic" });
  }

  topic.completed = true;
  await topic.save();

  // Award points based on priority score and estimated time
  const pointsEarned = Math.round((topic.priorityScore * 5) + (topic.estimatedTime / 2));
  
  const user = await User.findById(req.user._id);
  user.points = (user.points || 0) + pointsEarned;
  user.weeklyPoints = (user.weeklyPoints || 0) + pointsEarned;
  await user.save();

  await Task.updateMany(
    {
      user: req.user._id,
      subject: topic.subject._id,
      topic: topic.name,
      status: "pending"
    },
    {
      status: "completed"
    }
  );

  res.json({
    message: "Topic marked as completed",
    topic
  });
};
