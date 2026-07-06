import { supabase } from "./supabase";

export type Competition = {
  id: string;
  name: string;
  code: string;
  start_at: string;
  end_at: string;
};

export type Player = {
  id: string;
  competition_id: string;
  display_name: string;
};

export type LeaderboardPlayer = Player & {
  completedQuestIds: number[];
};

export async function createCompetitionRecord(input: {
  name: string;
  code: string;
  startAt: string;
  endAt: string;
}) {
  return supabase
    .from("competitions")
    .insert({
      name: input.name,
      code: input.code,
      start_at: input.startAt,
      end_at: input.endAt,
    })
    .select()
    .single();
}

export async function getCompetitionByCode(code: string) {
  return supabase.from("competitions").select("*").eq("code", code).single();
}

export async function getCompetitionById(id: string) {
  return supabase.from("competitions").select("*").eq("id", id).single();
}

export async function createPlayerRecord(input: {
  competitionId: string;
  displayName: string;
}) {
  return supabase
    .from("players")
    .insert({
      competition_id: input.competitionId,
      display_name: input.displayName,
    })
    .select()
    .single();
}

export async function getPlayerById(id: string) {
  return supabase.from("players").select("*").eq("id", id).single();
}

export async function getPlayerQuestIds(playerId: string) {
  const { data, error } = await supabase
    .from("player_quests")
    .select("quest_id")
    .eq("player_id", playerId);

  return {
    data: (data ?? []).map((row) => row.quest_id),
    error,
  };
}

export async function getLeaderboardPlayers(
  competitionId: string
): Promise<{ data: LeaderboardPlayer[]; error: string | null }> {
  const { data: players, error: playersError } = await supabase
    .from("players")
    .select("*")
    .eq("competition_id", competitionId);

  if (playersError) {
    return { data: [], error: playersError.message };
  }

  if (!players || players.length === 0) {
    return { data: [], error: null };
  }

  const playerIds = players.map((p) => p.id);

  const { data: questRows, error: questRowsError } = await supabase
    .from("player_quests")
    .select("player_id, quest_id")
    .in("player_id", playerIds);

  if (questRowsError) {
    return { data: [], error: questRowsError.message };
  }

  const rows = questRows ?? [];

  return {
    data: players.map((p) => ({
      ...p,
      completedQuestIds: rows
        .filter((row) => row.player_id === p.id)
        .map((row) => row.quest_id),
    })),
    error: null,
  };
}

export async function addCompletedQuest(input: {
  playerId: string;
  questId: number;
}) {
  return supabase.from("player_quests").insert({
    player_id: input.playerId,
    quest_id: input.questId,
  });
}

export async function removeCompletedQuest(input: {
  playerId: string;
  questId: number;
}) {
  return supabase
    .from("player_quests")
    .delete()
    .eq("player_id", input.playerId)
    .eq("quest_id", input.questId);
}