export const calculateFinalScore = (topic, allTopics, completedTopicNames) => {
  let score = topic.priorityScore || 0;

  // Foundational Boost: topics with introductory names get a high boost
  const foundationalKeywords = ["intro", "basic", "fundamental", "foundation", "start", "starting", "introduction"];
  const nameLower = topic.name.toLowerCase();
  if (foundationalKeywords.some((keyword) => nameLower.includes(keyword))) {
    score += 25;
  }

  // Dependency Boost: topics that other topics depend on get a boost
  const isPrerequisiteForOthers = allTopics.some((other) =>
    (other.dependsOn || []).some((dep) => dep.toLowerCase() === nameLower)
  );
  if (isPrerequisiteForOthers) {
    score += 10;
  }

  // Penalty if dependencies are not met
  const dependenciesMet = (topic.dependsOn || []).every((dep) =>
    completedTopicNames.has(dep.toLowerCase())
  );
  if (!dependenciesMet) {
    score -= 30;
  }

  return score;
};

export const getRecommendedTopics = (topics, limit = 4) => {
  const completedTopicNames = new Set(
    topics.filter((topic) => topic.completed).map((topic) => topic.name.toLowerCase())
  );

  const pendingTopics = topics.filter((topic) => !topic.completed);

  // Calculate scores for all pending topics
  const scoredTopics = pendingTopics.map((topic) => ({
    ...topic instanceof Object && "toObject" in topic ? topic.toObject() : topic,
    finalScore: calculateFinalScore(topic, topics, completedTopicNames)
  }));

  // Sort by final score, then priority, then stage, then creation date
  const sortedTopics = scoredTopics.sort((a, b) => {
    if (b.finalScore !== a.finalScore) {
      return b.finalScore - a.finalScore;
    }
    if (b.priorityScore !== a.priorityScore) {
      return b.priorityScore - a.priorityScore;
    }
    if (a.learningStage !== b.learningStage) {
      return a.learningStage - b.learningStage;
    }
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });

  // Add recommendedOrder (1-indexed)
  const orderedTopics = sortedTopics.map((topic, index) => ({
    ...topic,
    recommendedOrder: index + 1
  }));

  return limit ? orderedTopics.slice(0, limit) : orderedTopics;
};

export const classifyTopics = (topics, allTopics) => {
  const HIGH_THRESHOLD = 35;
  const foundationalKeywords = ["intro", "basic", "fundamental", "foundation", "start", "starting", "introduction"];

  return topics.map((topic) => {
    const nameLower = topic.name.toLowerCase();
    const isFoundational = foundationalKeywords.some((keyword) => nameLower.includes(keyword));
    
    // Check if this topic is a prerequisite for any other topic in the full list
    const isPrerequisiteForOthers = allTopics.some((other) =>
      (other.dependsOn || []).some((dep) => dep.toLowerCase() === nameLower)
    );

    let category = "skippable";
    if (topic.priorityScore >= HIGH_THRESHOLD || isFoundational || isPrerequisiteForOthers) {
      category = "must-do";
    }

    return {
      ...topic instanceof Object && "toObject" in topic ? topic.toObject() : topic,
      category
    };
  });
};
