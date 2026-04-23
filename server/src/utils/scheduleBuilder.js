import { getRecommendedTopics } from "./topicRecommendations.js";

const startOfDay = (date) => {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
};

const distributeMinutes = (subjects, totalDailyMinutes) => {
  const allocation = new Map();

  if (!subjects.length || totalDailyMinutes <= 0) {
    return allocation;
  }

  const totalScore = subjects.reduce((sum, subject) => sum + subject.subjectScore, 0) || 1;
  let usedMinutes = 0;

  subjects.forEach((subject) => {
    const subjectMinutes = Math.floor((subject.subjectScore / totalScore) * totalDailyMinutes);
    allocation.set(subject.subjectId, subjectMinutes);
    usedMinutes += subjectMinutes;
  });

  let remaining = totalDailyMinutes - usedMinutes;
  const sorted = [...subjects].sort((a, b) => b.subjectScore - a.subjectScore);
  let index = 0;

  while (remaining > 0 && sorted.length) {
    const current = sorted[index % sorted.length];
    allocation.set(current.subjectId, (allocation.get(current.subjectId) || 0) + 1);
    remaining -= 1;
    index += 1;
  }

  return allocation;
};

const getDaysLeft = (examDate, currentDate) =>
  Math.max(
    1,
    Math.ceil((startOfDay(examDate).getTime() - startOfDay(currentDate).getTime()) / (1000 * 60 * 60 * 24))
  );

export const buildScheduleTasks = ({ subjects, topicsBySubject, userId, dailyAvailableHours }) => {
  const totalDailyMinutes = Math.max(Number(dailyAvailableHours || 0) * 60, 0);
  const today = startOfDay(new Date());
  const tasks = [];

  const subjectStates = subjects.map((subject) => {
    const allTopics = topicsBySubject.get(String(subject._id)) || [];
    const pendingTopics = allTopics.filter((topic) => !topic.completed);

    return {
      subject,
      subjectId: String(subject._id),
      allTopics: [...allTopics],
      remainingTopics: [...pendingTopics],
      totalRequiredTime: pendingTopics.reduce((sum, topic) => sum + topic.estimatedTime, 0),
      scheduledTopics: 0,
      totalAvailableTime: 0
    };
  });

  const lastExamDate = new Date(
    Math.max(...subjects.map((subject) => startOfDay(subject.examDate).getTime()))
  );

  for (let cursorDate = new Date(today); cursorDate <= lastExamDate; cursorDate.setDate(cursorDate.getDate() + 1)) {
    const activeStates = subjectStates
      .map((state) => {
        const daysLeft = getDaysLeft(state.subject.examDate, cursorDate);
        const remainingWorkMinutes = state.remainingTopics.reduce(
          (sum, topic) => sum + topic.estimatedTime,
          0
        );
        const daysLeftWeight = Math.min(12, Math.max(1, 14 - daysLeft));
        const remainingWorkWeight = Math.max(1, Math.ceil(remainingWorkMinutes / 60));

        return {
          ...state,
          daysLeft,
          subjectScore: daysLeftWeight + remainingWorkWeight
        };
      })
      .filter(
        (state) =>
          state.remainingTopics.length > 0 && startOfDay(state.subject.examDate) >= startOfDay(cursorDate)
      );

    if (!activeStates.length) {
      continue;
    }

    const allocation = distributeMinutes(activeStates, totalDailyMinutes);

    for (const activeState of activeStates) {
      const originalState = subjectStates.find((state) => state.subjectId === activeState.subjectId);
      let remainingMinutes = allocation.get(activeState.subjectId) || 0;
      originalState.totalAvailableTime += remainingMinutes;

      while (remainingMinutes > 0 && originalState.remainingTopics.length > 0) {
        // Use the smart recommendation system to pick the best next topic
        const currentTopicsForSubject = originalState.allTopics.map(t => {
          const isPending = originalState.remainingTopics.some(rt => String(rt._id) === String(t._id));
          return { ...t.toObject ? t.toObject() : t, completed: !isPending };
        });

        const recommendations = getRecommendedTopics(currentTopicsForSubject, 1);
        const nextTopic = recommendations[0];

        if (!nextTopic) break;

        if (nextTopic.estimatedTime > remainingMinutes && remainingMinutes !== allocation.get(activeState.subjectId)) {
          break;
        }

        tasks.push({
          user: userId,
          subject: originalState.subject._id,
          topic: nextTopic.name,
          date: new Date(cursorDate),
          status: "pending"
        });

        originalState.remainingTopics = originalState.remainingTopics.filter(
          (topic) => String(topic._id) !== String(nextTopic._id)
        );
        originalState.scheduledTopics += 1;
        remainingMinutes -= Math.min(nextTopic.estimatedTime, remainingMinutes);
      }
    }
  }

  return {
    tasks,
    summary: subjectStates.map((state) => ({
      subjectId: state.subjectId,
      subjectName: state.subject.name,
      totalRequiredTime: state.totalRequiredTime,
      totalAvailableTime: state.totalAvailableTime,
      scheduledTopics: state.scheduledTopics,
      skippedTopics: state.remainingTopics.length,
      recoveryMode: state.totalRequiredTime > state.totalAvailableTime
    }))
  };
};
