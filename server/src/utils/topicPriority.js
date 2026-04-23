const clampScore = (value) => Math.min(3, Math.max(1, Number(value) || 1));

const inferComplexityFromName = (name) => {
  const cleaned = name.trim();
  const words = cleaned.split(/\s+/).length;

  if (words >= 5 || cleaned.length >= 28) {
    return 3;
  }

  if (words >= 3 || cleaned.length >= 14) {
    return 2;
  }

  return 1;
};

const estimateTimeFromComplexity = (complexity) => {
  if (complexity === 3) {
    return 90;
  }

  if (complexity === 2) {
    return 60;
  }

  return 30;
};

const computePriorityScore = ({ learningStage, importance, complexity, depCount }) => {
  let score = (4 - learningStage) * 10 + importance + complexity;

  // Foundational boost: high priority for stage 1
  if (learningStage === 1) score += 15;

  // Dependency depth: topics that many others depend on get a boost
  score += (depCount || 0) * 5;

  return score;
};

const buildFallbackDependencyList = (topicNames, currentIndex) => {
  if (currentIndex === 0) {
    return [];
  }

  if (currentIndex === 1) {
    return [topicNames[0]];
  }

  return [topicNames[currentIndex - 1]];
};

export const buildHeuristicMetadata = (topicName, topicNames, currentIndex) => {
  const complexity = inferComplexityFromName(topicName);
  const learningStage =
    currentIndex === 0 ? 1 : currentIndex <= Math.ceil(topicNames.length / 2) ? 2 : 3;
  const dependencyLevel = currentIndex === 0 ? 1 : Math.min(3, learningStage);
  const importance = complexity >= 3 ? 3 : 2;
  const dependsOn = buildFallbackDependencyList(topicNames, currentIndex);

  return {
    importance,
    complexity,
    dependencyLevel,
    learningStage,
    dependsOn,
    priorityScore: computePriorityScore({ learningStage, importance, complexity }),
    estimatedTime: estimateTimeFromComplexity(complexity),
    source: "heuristic"
  };
};

const extractJsonBlock = (text) => {
  const fencedMatch = text.match(/```json\s*([\s\S]*?)```/i);
  if (fencedMatch) {
    return fencedMatch[1];
  }

  return text;
};

const isValidDependsOn = (dependsOn, topicNames) =>
  Array.isArray(dependsOn) &&
  dependsOn.every(
    (item) =>
      typeof item === "string" &&
      topicNames.some((topicName) => topicName.toLowerCase() === item.toLowerCase())
  );

const isValidAiItem = (item, topicNames) =>
  item &&
  typeof item.topic === "string" &&
  [1, 2, 3].includes(Number(item.importance)) &&
  [1, 2, 3].includes(Number(item.complexity)) &&
  [1, 2, 3].includes(Number(item.dependencyLevel)) &&
  [1, 2, 3].includes(Number(item.learningStage)) &&
  isValidDependsOn(item.dependsOn || [], topicNames);

const validateAiPayload = (payload, topicNames) => {
  if (!Array.isArray(payload)) {
    return null;
  }

  const normalizedRequested = new Set(topicNames.map((topic) => topic.toLowerCase()));
  const normalizedResponse = new Set();

  for (const item of payload) {
    if (!isValidAiItem(item, topicNames)) {
      return null;
    }

    normalizedResponse.add(item.topic.toLowerCase());
  }

  if (normalizedRequested.size !== normalizedResponse.size) {
    return null;
  }

  for (const topic of normalizedRequested) {
    if (!normalizedResponse.has(topic)) {
      return null;
    }
  }

  return payload;
};

const normalizeDependsOn = (topic, dependsOn) =>
  dependsOn
    .filter((dependency) => dependency.toLowerCase() !== topic.toLowerCase())
    .map((dependency) => dependency.trim());

const fetchGeminiMetadata = async (topicNames) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

  if (!apiKey) {
    return null;
  }

  const prompt = `
You are building a dependency-aware study planner.
Return only a JSON array. Each item must contain:
- topic
- importance (1 to 3)
- complexity (1 to 3)
- dependencyLevel (1 to 3)
- learningStage (1 = foundational, 2 = intermediate, 3 = advanced)
- dependsOn (array of topic names from the provided list)

Rules:
- Foundational topics like introductions and prerequisites should receive learningStage 1.
- Intermediate bridge topics should receive learningStage 2.
- Advanced topics should receive learningStage 3.
- A topic must not depend on itself.
- dependsOn should only contain real prerequisite topics from the provided list.
- If a topic has no prerequisite, return an empty array.

Topics:
${topicNames.map((topic, index) => `${index + 1}. ${topic}`).join("\n")}
`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: prompt
              }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: "application/json"
        }
      })
    }
  );

  if (!response.ok) {
    console.log("Gemini API request failed with status:", response.status);
    return null;
  }

  const data = await response.json();
  console.log("Gemini raw response:", JSON.stringify(data).slice(0, 1000));
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!rawText) {
    return null;
  }

  try {
    const parsed = JSON.parse(extractJsonBlock(rawText));
    return validateAiPayload(parsed, topicNames);
  } catch {
    return null;
  }
};

export const cleanTopicName = (value) =>
  value
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/www\.\S+/gi, " ")
    .replace(/[|<>[\]{}]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export const getPriorityMetadata = async (topicNames) => {
  const aiPayload = await fetchGeminiMetadata(topicNames);
  const metadataByTopic = new Map();

  if (aiPayload) {
    // First pass: Build initial metadata
    aiPayload.forEach((item) => {
      const importance = clampScore(item.importance);
      const complexity = clampScore(item.complexity);
      const dependencyLevel = clampScore(item.dependencyLevel);
      const learningStage = clampScore(item.learningStage);

      metadataByTopic.set(item.topic.toLowerCase(), {
        importance,
        complexity,
        dependencyLevel,
        learningStage,
        dependsOn: normalizeDependsOn(item.topic, item.dependsOn || []),
        source: "gemini"
      });
    });

    // Second pass: Calculate dependency count (how many topics depend on this one)
    metadataByTopic.forEach((data, topicName) => {
      let depCount = 0;
      metadataByTopic.forEach((otherData) => {
        if (otherData.dependsOn.some((d) => d.toLowerCase() === topicName.toLowerCase())) {
          depCount += 1;
        }
      });
      data.depCount = depCount;
      data.priorityScore = computePriorityScore({
        learningStage: data.learningStage,
        importance: data.importance,
        complexity: data.complexity,
        depCount
      });
      data.estimatedTime = estimateTimeFromComplexity(data.complexity);
    });
  }

  return topicNames.map((topic, index) => {
    const aiData = metadataByTopic.get(topic.toLowerCase());
    if (aiData) {
      return { topic, ...aiData };
    }

    // Heuristic fallback
    const heuristic = buildHeuristicMetadata(topic, topicNames, index);
    // For heuristic, we don't have a full dependency graph easily, but we can do a simple count
    let depCount = 0;
    topicNames.forEach((name, idx) => {
      const deps = buildFallbackDependencyList(topicNames, idx);
      if (deps.some((d) => d.toLowerCase() === topic.toLowerCase())) {
        depCount += 1;
      }
    });

    return {
      topic,
      ...heuristic,
      priorityScore: computePriorityScore({
        learningStage: heuristic.learningStage,
        importance: heuristic.importance,
        complexity: heuristic.complexity,
        depCount
      })
    };
  });
};
