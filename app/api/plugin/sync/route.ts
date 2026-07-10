import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import quests from "../../../../data/quests.json";

type PluginQuest = {
  name?: unknown;
  state?: unknown;
};

type PluginSyncBody = {
  competitionCode?: unknown;
  rsn?: unknown;
  quests?: unknown;
};

type QuestRecord = {
  id: number;
  name: string;
};

type MatchedQuestState = {
  questId: number;
  state: string;
};

function normalizeQuestName(value: string) {
  return value
    .trim()
    .toLocaleLowerCase("en")
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, " ");
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as PluginSyncBody;

    const competitionCode =
      typeof body.competitionCode === "string"
        ? body.competitionCode.trim().toUpperCase()
        : "";

    const rsn =
      typeof body.rsn === "string"
        ? body.rsn.trim()
        : "";

    const submittedQuests = Array.isArray(body.quests)
      ? (body.quests as PluginQuest[])
      : [];

    if (!competitionCode || !rsn || submittedQuests.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "competitionCode, rsn, and quests are required.",
        },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        {
          success: false,
          error: "Server Supabase configuration is missing.",
        },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    // Find competition
    const { data: competition, error: competitionError } =
      await supabase
        .from("competitions")
        .select("id, name, code")
        .eq("code", competitionCode)
        .maybeSingle();

    if (competitionError) {
      return NextResponse.json(
        {
          success: false,
          error: competitionError.message,
        },
        { status: 500 }
      );
    }

    if (!competition) {
      return NextResponse.json(
        {
          success: false,
          error: "Competition code was not found.",
        },
        { status: 404 }
      );
    }

    // Find registered player by competition and exact RSN
    const { data: matchingPlayers, error: playerError } =
      await supabase
        .from("players")
        .select("id, display_name")
        .eq("competition_id", competition.id)
        .ilike("display_name", rsn)
        .limit(2);

    if (playerError) {
      return NextResponse.json(
        {
          success: false,
          error: playerError.message,
        },
        { status: 500 }
      );
    }

    if (!matchingPlayers || matchingPlayers.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: `${rsn} is not registered in this competition.`,
        },
        { status: 404 }
      );
    }

    if (matchingPlayers.length > 1) {
      return NextResponse.json(
        {
          success: false,
          error: `More than one participant is registered as ${rsn}.`,
        },
        { status: 409 }
      );
    }

    const player = matchingPlayers[0];

    // Match RuneLite quest names to website quest IDs
    const questLookup = new Map(
      (quests as QuestRecord[]).map((quest) => [
        normalizeQuestName(quest.name),
        quest,
      ])
    );

    const matchedQuestStates: MatchedQuestState[] = [];
    const unmatchedQuestNames: string[] = [];

    for (const submittedQuest of submittedQuests) {
      if (
        typeof submittedQuest.name !== "string" ||
        typeof submittedQuest.state !== "string"
      ) {
        continue;
      }

      const normalizedName = normalizeQuestName(
        submittedQuest.name
      );

      const matchedQuest = questLookup.get(normalizedName);

      if (!matchedQuest) {
        unmatchedQuestNames.push(submittedQuest.name);
        continue;
      }

      matchedQuestStates.push({
        questId: matchedQuest.id,
        state: submittedQuest.state.toUpperCase(),
      });
    }

    // Check whether this player already has a baseline
    const { data: baselineRows, error: baselineError } =
      await supabase
        .from("player_quest_baseline")
        .select("quest_id, state")
        .eq("player_id", player.id);

    if (baselineError) {
      return NextResponse.json(
        {
          success: false,
          error: baselineError.message,
        },
        { status: 500 }
      );
    }

    const existingBaseline = baselineRows ?? [];

    // FIRST SYNC: create baseline and award zero points
    if (existingBaseline.length === 0) {
      // Remove the old test rows that incorrectly awarded points
      const { error: cleanupError } = await supabase
        .from("player_quests")
        .delete()
        .eq("player_id", player.id);

      if (cleanupError) {
        return NextResponse.json(
          {
            success: false,
            error: cleanupError.message,
          },
          { status: 500 }
        );
      }

      const baselineInsertRows = matchedQuestStates.map(
        (quest) => ({
          player_id: player.id,
          quest_id: quest.questId,
          state: quest.state,
          updated_at: new Date().toISOString(),
        })
      );

      const { error: baselineInsertError } = await supabase
        .from("player_quest_baseline")
        .insert(baselineInsertRows);

      if (baselineInsertError) {
        return NextResponse.json(
          {
            success: false,
            error: baselineInsertError.message,
          },
          { status: 500 }
        );
      }

      const finishedAtStart = matchedQuestStates.filter(
        (quest) => quest.state === "FINISHED"
      ).length;

      return NextResponse.json({
        success: true,
        mode: "baseline_created",
        competition: competition.name,
        rsn: player.display_name,
        questsReceived: submittedQuests.length,
        matchedQuests: matchedQuestStates.length,
        finishedAtStart,
        pointsAwarded: 0,
        unmatchedQuestNames,
      });
    }

    // LATER SYNCS: compare current state to previous stored state
    const previousStateByQuestId = new Map(
      existingBaseline.map((row) => [
        Number(row.quest_id),
        String(row.state),
      ])
    );

    const newlyFinishedQuestIds = matchedQuestStates
      .filter((quest) => {
        const previousState =
          previousStateByQuestId.get(quest.questId);

        return (
          quest.state === "FINISHED" &&
          previousState !== "FINISHED"
        );
      })
      .map((quest) => quest.questId);

    // Prevent duplicate point-awarding rows
    const { data: existingCompletedRows, error: completedError } =
      await supabase
        .from("player_quests")
        .select("quest_id")
        .eq("player_id", player.id);

    if (completedError) {
      return NextResponse.json(
        {
          success: false,
          error: completedError.message,
        },
        { status: 500 }
      );
    }

    const alreadyAwardedQuestIds = new Set(
      (existingCompletedRows ?? []).map((row) =>
        Number(row.quest_id)
      )
    );

    const questIdsToAward = newlyFinishedQuestIds.filter(
      (questId) => !alreadyAwardedQuestIds.has(questId)
    );

    if (questIdsToAward.length > 0) {
      const { error: awardError } = await supabase
        .from("player_quests")
        .insert(
          questIdsToAward.map((questId) => ({
            player_id: player.id,
            quest_id: questId,
          }))
        );

      if (awardError) {
        return NextResponse.json(
          {
            success: false,
            error: awardError.message,
          },
          { status: 500 }
        );
      }
    }

    // Update stored quest states for the next comparison
    const baselineUpdateRows = matchedQuestStates.map(
      (quest) => ({
        player_id: player.id,
        quest_id: quest.questId,
        state: quest.state,
        updated_at: new Date().toISOString(),
      })
    );

    const { error: updateError } = await supabase
      .from("player_quest_baseline")
      .upsert(baselineUpdateRows, {
        onConflict: "player_id,quest_id",
      });

    if (updateError) {
      return NextResponse.json(
        {
          success: false,
          error: updateError.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      mode: "quest_sync",
      competition: competition.name,
      rsn: player.display_name,
      questsReceived: submittedQuests.length,
      newlyFinished: questIdsToAward.length,
      totalCompetitionCompletions:
        alreadyAwardedQuestIds.size + questIdsToAward.length,
      unmatchedQuestNames,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error";

    return NextResponse.json(
      {
        success: false,
        error: `Invalid request: ${message}`,
      },
      { status: 400 }
    );
  }
}