export type SimulationStatus = "idle" | "running" | "finished";

export interface TeamScore {
  team: string;
  goals: number;
}

export interface MatchScore {
  homeTeam: TeamScore;
  awayTeam: TeamScore;
}

export interface GoalEvent {
  tick: number;
  team: string;
  scoreboard: MatchScore[];
}

export interface SimulationState {
  name: string | null;
  status: SimulationStatus;
  tick: number;
  startedAt: number | null;
  finishedAt: number | null;
  lastStartedAt: number | null;
  scoreboard: MatchScore[];
}

export interface FinishResult {
  state: SimulationState;
  reason: "manual" | "automatic";
}
