const startOfDay = (date) => {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
};

const toHours = (minutes) => Number((minutes / 60).toFixed(1));

export const buildSubjectInsights = ({ subjects, topicsBySubject, dailyAvailableHours }) => {
  const today = startOfDay(new Date());
  const totalDailyMinutes = Math.max(Number(dailyAvailableHours || 0) * 60, 0);

  const insights = subjects.map((subject) => {
    const topics = topicsBySubject.get(String(subject._id)) || [];
    const pendingTopics = topics.filter((topic) => !topic.completed);
    const completedTopics = topics.filter((topic) => topic.completed);
    const totalWorkloadMinutes = pendingTopics.reduce((sum, topic) => sum + topic.estimatedTime, 0);
    const daysLeft = Math.max(
      1,
      Math.ceil((startOfDay(subject.examDate).getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
    );
    const examUrgency = Math.min(12, Math.max(1, 14 - daysLeft));
    const workloadWeight = Math.max(1, Math.ceil(totalWorkloadMinutes / 60));
    const subjectScore = examUrgency + workloadWeight;
    const progressPercent = topics.length
      ? Math.round((completedTopics.length / topics.length) * 100)
      : 0;

    return {
      subjectId: String(subject._id),
      daysLeft,
      pendingTopicsCount: pendingTopics.length,
      completedTopicsCount: completedTopics.length,
      totalTopicsCount: topics.length,
      totalWorkloadMinutes,
      examUrgency,
      workloadWeight,
      subjectScore,
      progressPercent
    };
  });

  const totalScore = insights.reduce((sum, subject) => sum + subject.subjectScore, 0) || 1;

  return insights.map((insight) => {
    const allocatedDailyMinutes = totalDailyMinutes
      ? Math.round((insight.subjectScore / totalScore) * totalDailyMinutes)
      : 0;

    const totalAvailableMinutes = insight.daysLeft * allocatedDailyMinutes;
    const isOverloaded = insight.totalWorkloadMinutes > totalAvailableMinutes;
    const realisticallyCompletablePercent = insight.totalWorkloadMinutes > 0
      ? Math.min(100, Math.round((totalAvailableMinutes / insight.totalWorkloadMinutes) * 100))
      : 100;

    return {
      ...insight,
      allocatedDailyMinutes,
      allocatedDailyHours: toHours(allocatedDailyMinutes),
      totalAvailableMinutes,
      isOverloaded,
      realisticallyCompletablePercent
    };
  });
};
