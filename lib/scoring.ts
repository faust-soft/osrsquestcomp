export type Quest = {
  id: number;
  name: string;
  questPoints: number;
  difficulty: string;
  length: string;
  members: boolean;
  series?: string;
  releaseDate?: string;
};

const lengthPoints: Record<string, number> = {
  "Very Short": 1,
  Short: 2,
  "Short-Medium": 3,
  Medium: 4,
  "Medium-Long": 5,
  Long: 7,
  "Very Long": 12,
};

const difficultyPoints: Record<string, number> = {
  Novice: 1,
  Intermediate: 2,
  Experienced: 4,
  Master: 6,
  Grandmaster: 11,
  Special: 4,
};

export function isRfdQuest(quest: Quest) {
  return quest.name.startsWith("RFD - ");
}

export function isCulinaromancerQuest(quest: Quest) {
  return quest.name === "RFD - Defeating the Culinaromancer";
}

export function getQuestScore(quest: Quest) {
  if (isRfdQuest(quest)) return 3;

  return (
    (lengthPoints[quest.length] ?? 3) +
    (difficultyPoints[quest.difficulty] ?? 2) +
    quest.questPoints * 0.5
  );
}

export function getCompletionBonus(effectiveQuestCount: number) {
  if (effectiveQuestCount <= 10) return effectiveQuestCount * 2;
  return 20 + (effectiveQuestCount - 10);
}

export function calculatePlayerStats(questList: Quest[], completedIds: number[]) {
  const completedQuests = questList.filter((quest) =>
    completedIds.includes(quest.id)
  );

  const completedRfdQuests = completedQuests.filter(isRfdQuest);
  const completedCulinaromancer =
    completedRfdQuests.some(isCulinaromancerQuest);

  const normalCompletedQuests = completedQuests.filter(
    (quest) => !isRfdQuest(quest)
  );

  const questScore = completedQuests.reduce(
    (total, quest) => total + getQuestScore(quest),
    0
  );

  const rfdBaseScore = completedRfdQuests.length * 3;
  const rfdMultiplierBonus = completedCulinaromancer ? rfdBaseScore * 0.5 : 0;

  const effectiveQuestCount =
    normalCompletedQuests.length + (completedCulinaromancer ? 1 : 0);

  const completionBonus = getCompletionBonus(effectiveQuestCount);

  const totalQuestPoints = completedQuests.reduce(
    (total, quest) => total + quest.questPoints,
    0
  );

  return {
    score: questScore + rfdMultiplierBonus + completionBonus,
    completionBonus,
    totalQuestPoints,
    completedQuestCount: completedQuests.length,
    effectiveQuestCount,
    rfdCompletedCount: completedRfdQuests.length,
  };
}