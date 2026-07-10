"use client";

import { useEffect, useMemo, useState } from "react";
import quests from "../data/quests.json";
import { supabase } from "../lib/supabase";
import { Quest, calculatePlayerStats, getQuestScore } from "../lib/scoring";
import {
  Competition,
  Player,
  LeaderboardPlayer,
  createCompetitionRecord,
  getCompetitionByCode,
  getCompetitionById,
  createPlayerRecord,
  getPlayerById,
  getPlayerQuestIds,
  getPlayerBaselineFinishedQuestIds,
  getLeaderboardPlayers,
  addCompletedQuest,
  removeCompletedQuest,
} from "../lib/database";
import { HomeScreen } from "../components/HomeScreen";
import { CreateCompetitionScreen } from "../components/CreateCompetitionScreen";
import { JoinCompetitionScreen } from "../components/JoinCompetitionScreen";
import { CompetitionHeader } from "../components/CompetitionHeader";
import { ScoreCards } from "../components/ScoreCards";
import { Leaderboard } from "../components/Leaderboard";
import { QuestList } from "../components/QuestList";

type SortMode = "alphabetical" | "score-high" | "score-low";
type QuestFilter = "all" | "completed" | "incomplete";
type Screen = "home" | "create" | "join" | "competition";

const SESSION_KEY = "osrsQuestCompSession";

function generateCompetitionCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";

  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }

  return code;
}

function getCountdown(endAt: string) {
  const diff = new Date(endAt).getTime() - Date.now();

  if (diff <= 0) {
    return "Competition ended";
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);

  return `${days}d ${hours}h ${minutes}m remaining`;
}

export default function Home() {
  const questList = quests as Quest[];

  const [screen, setScreen] = useState<Screen>("home");
  const [competition, setCompetition] = useState<Competition | null>(null);
  const [player, setPlayer] = useState<Player | null>(null);

  // Quests completed during the competition.
  const [completedIds, setCompletedIds] = useState<number[]>([]);

  // Quests that were already finished when the plugin baseline was created.
  const [baselineFinishedIds, setBaselineFinishedIds] = useState<number[]>([]);

  const [leaderboard, setLeaderboard] = useState<LeaderboardPlayer[]>([]);
  const [sortMode, setSortMode] = useState<SortMode>("alphabetical");
  const [questFilter, setQuestFilter] = useState<QuestFilter>("all");
  const [countdown, setCountdown] = useState("");
  const [createName, setCreateName] = useState("");
  const [createStart, setCreateStart] = useState("");
  const [createEnd, setCreateEnd] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [joinName, setJoinName] = useState("");
  const [message, setMessage] = useState("");

  async function loadPlayerQuestIds(playerId: string) {
    const { data, error } = await getPlayerQuestIds(playerId);

    if (error) {
      setMessage(error.message);
      return [];
    }

    return data;
  }

  async function loadBaselineFinishedQuestIds(playerId: string) {
    const { data, error } =
      await getPlayerBaselineFinishedQuestIds(playerId);

    if (error) {
      setMessage(error.message);
      return [];
    }

    return data;
  }

  async function loadLeaderboard(competitionId: string) {
    const { data, error } = await getLeaderboardPlayers(competitionId);

    if (error) {
      setMessage(error);
      return;
    }

    setLeaderboard(data);
  }

  async function restoreSession() {
    const raw = localStorage.getItem(SESSION_KEY);

    if (!raw) {
      return;
    }

    const session = JSON.parse(raw) as {
      competitionId: string;
      playerId: string;
    };

    const { data: comp } = await getCompetitionById(session.competitionId);
    const { data: savedPlayer } = await getPlayerById(session.playerId);

    if (!comp || !savedPlayer) {
      localStorage.removeItem(SESSION_KEY);
      return;
    }

    setCompetition(comp);
    setPlayer(savedPlayer);

    setCompletedIds(
      await loadPlayerQuestIds(savedPlayer.id)
    );

    setBaselineFinishedIds(
      await loadBaselineFinishedQuestIds(savedPlayer.id)
    );

    await loadLeaderboard(comp.id);
    setScreen("competition");
  }

  useEffect(() => {
    restoreSession();
  }, []);

  useEffect(() => {
    if (!competition) {
      return;
    }

    setCountdown(getCountdown(competition.end_at));

    const interval = setInterval(() => {
      setCountdown(getCountdown(competition.end_at));
    }, 60000);

    return () => clearInterval(interval);
  }, [competition]);

  useEffect(() => {
    if (!competition) {
      return;
    }

    const channel = supabase
      .channel(`competition-${competition.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "players",
        },
        () => loadLeaderboard(competition.id)
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "player_quest_baseline",
        },
        async () => {
          if (!player) {
            return;
          }

          setBaselineFinishedIds(
            await loadBaselineFinishedQuestIds(player.id)
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "player_quests",
        },
        async () => {
          await loadLeaderboard(competition.id);

          if (!player) {
            return;
          }

          setCompletedIds(
            await loadPlayerQuestIds(player.id)
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [competition, player]);

  async function createCompetition() {
    setMessage("");

    if (!createName || !createStart || !createEnd) {
      setMessage("Fill out all create fields.");
      return;
    }

    const code = generateCompetitionCode();

    const { data, error } = await createCompetitionRecord({
      name: createName.trim(),
      code,
      startAt: new Date(createStart).toISOString(),
      endAt: new Date(createEnd).toISOString(),
    });

    if (error) {
      setMessage(error.message);
      return;
    }

    setCompetition(data);
    setScreen("join");
    setJoinCode(code);
    setMessage(`Competition created. Share code: ${code}`);
  }

  async function joinCompetition() {
    setMessage("");

    const code = joinCode.trim().toUpperCase();
    const displayName = joinName.trim();

    if (!code || !displayName) {
      setMessage("Enter a competition code and player name.");
      return;
    }

    const { data: comp } = await getCompetitionByCode(code);

    if (!comp) {
      setMessage("Competition not found.");
      return;
    }

    const { data: newPlayer, error } = await createPlayerRecord({
      competitionId: comp.id,
      displayName,
    });

    if (error) {
      setMessage(error.message);
      return;
    }

    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        competitionId: comp.id,
        playerId: newPlayer.id,
      })
    );

    setCompetition(comp);
    setPlayer(newPlayer);

    setCompletedIds(
      await loadPlayerQuestIds(newPlayer.id)
    );

    setBaselineFinishedIds(
      await loadBaselineFinishedQuestIds(newPlayer.id)
    );

    await loadLeaderboard(comp.id);
    setScreen("competition");
  }

  async function toggleQuest(id: number) {
    if (!player || !competition) {
      return;
    }

    if (baselineFinishedIds.includes(id)) {
      setMessage(
        "That quest was already finished when your competition baseline was created."
      );
      return;
    }

    if (new Date(competition.end_at).getTime() <= Date.now()) {
      setMessage("This competition has ended. Scores are locked.");
      return;
    }

    const alreadyCompleted = completedIds.includes(id);

    if (alreadyCompleted) {
      await removeCompletedQuest({
        playerId: player.id,
        questId: id,
      });

      setCompletedIds((current) =>
        current.filter((questId) => questId !== id)
      );
    } else {
      await addCompletedQuest({
        playerId: player.id,
        questId: id,
      });

      setCompletedIds((current) => [...current, id]);
    }

    await loadLeaderboard(competition.id);
  }

  function leaveCompetition() {
    localStorage.removeItem(SESSION_KEY);

    setCompetition(null);
    setPlayer(null);
    setCompletedIds([]);
    setBaselineFinishedIds([]);
    setLeaderboard([]);
    setScreen("home");
  }

  const competitionEnded = competition
    ? new Date(competition.end_at).getTime() <= Date.now()
    : false;

  const filteredAndSortedQuests = useMemo(() => {
    // Remove quests that were already complete when the baseline was created.
    let copy = questList.filter(
      (quest) => !baselineFinishedIds.includes(quest.id)
    );

    if (questFilter === "completed") {
      copy = copy.filter((quest) =>
        completedIds.includes(quest.id)
      );
    }

    if (questFilter === "incomplete") {
      copy = copy.filter(
        (quest) => !completedIds.includes(quest.id)
      );
    }

    if (sortMode === "alphabetical") {
      return copy.sort((a, b) =>
        a.name.localeCompare(b.name)
      );
    }

    if (sortMode === "score-high") {
      return copy.sort(
        (a, b) => getQuestScore(b) - getQuestScore(a)
      );
    }

    return copy.sort(
      (a, b) => getQuestScore(a) - getQuestScore(b)
    );
  }, [
    questList,
    completedIds,
    baselineFinishedIds,
    questFilter,
    sortMode,
  ]);

  const stats = calculatePlayerStats(
    questList,
    completedIds
  );

  const sortedLeaderboard = leaderboard
    .map((leaderboardPlayer) => ({
      ...leaderboardPlayer,
      stats: calculatePlayerStats(
        questList,
        leaderboardPlayer.completedQuestIds
      ),
    }))
    .sort((a, b) => b.stats.score - a.stats.score);

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 p-8">
      <h1 className="text-4xl font-bold mb-2">
        OSRS Quest Competition
      </h1>

      <p className="text-zinc-400 mb-8">
        Clan quest competition tracker.
      </p>

      {message && (
        <div className="mb-6 rounded border border-yellow-700 bg-yellow-950/40 p-4">
          {message}
        </div>
      )}

      {screen === "home" && (
        <HomeScreen
          onCreate={() => setScreen("create")}
          onJoin={() => setScreen("join")}
        />
      )}

      {screen === "create" && (
        <CreateCompetitionScreen
          createName={createName}
          createStart={createStart}
          createEnd={createEnd}
          setCreateName={setCreateName}
          setCreateStart={setCreateStart}
          setCreateEnd={setCreateEnd}
          onCreate={createCompetition}
          onBack={() => setScreen("home")}
        />
      )}

      {screen === "join" && (
        <JoinCompetitionScreen
          joinCode={joinCode}
          joinName={joinName}
          setJoinCode={setJoinCode}
          setJoinName={setJoinName}
          onJoin={joinCompetition}
          onBack={() => setScreen("home")}
        />
      )}

      {screen === "competition" && competition && player && (
        <>
          <CompetitionHeader
            competition={competition}
            player={player}
            countdown={countdown}
            competitionEnded={competitionEnded}
            onLeave={leaveCompetition}
          />

          <ScoreCards
            stats={stats}
            questDatabaseCount={questList.length}
          />

          <Leaderboard
            leaderboard={sortedLeaderboard}
          />

          <QuestList
            quests={filteredAndSortedQuests}
            completedIds={completedIds}
            sortMode={sortMode}
            questFilter={questFilter}
            competitionEnded={competitionEnded}
            setSortMode={setSortMode}
            setQuestFilter={setQuestFilter}
            onToggleQuest={toggleQuest}
          />
        </>
      )}
    </main>
  );
}