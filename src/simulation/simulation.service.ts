import { BadRequestException, Injectable, OnModuleDestroy } from "@nestjs/common";
import { SimulationGateway } from "./simulation.gateway";
import {
  FinishResult,
  GoalEvent,
  MatchScore,
  SimulationState
} from "./types/simulation.types";

const SIMULATION_DURATION_SECONDS = 9;
const START_COOLDOWN_MS = 5000;

@Injectable()
export class SimulationService implements OnModuleDestroy {
  private readonly fixtures: Array<[string, string]> = [
    ["Germany", "Poland"],
    ["Brazil", "Mexico"],
    ["Argentina", "Uruguay"]
  ];

  private state: SimulationState = this.createDefaultState();
  private intervalRef: NodeJS.Timeout | null = null;

  constructor(private readonly gateway: SimulationGateway) {}

  getState(): SimulationState {
    return this.cloneState(this.state);
  }

  start(name: string): SimulationState {
    return this.beginSimulation(name, true);
  }

  finishManually(): FinishResult {
    if (this.state.status !== "running") {
      throw new BadRequestException("Simulation is not running");
    }

    const result = this.finish("manual");
    this.gateway.emitFinished(result);
    return result;
  }

  restart(): SimulationState {
    if (this.state.status !== "finished" || this.state.name === null) {
      throw new BadRequestException("Simulation must be finished before restart");
    }

    const started = this.beginSimulation(this.state.name, false);
    this.gateway.emitRestarted(started);
    return started;
  }

  onModuleDestroy(): void {
    this.clearIntervalIfNeeded();
  }

  private beginSimulation(name: string, enforceCooldown: boolean): SimulationState {
    if (this.state.status === "running") {
      throw new BadRequestException("Simulation is already running");
    }

    const now = Date.now();
    if (
      enforceCooldown &&
      this.state.lastStartedAt !== null &&
      now - this.state.lastStartedAt < START_COOLDOWN_MS
    ) {
      throw new BadRequestException("Simulation can be started once per 5 seconds");
    }

    this.state = {
      name,
      status: "running",
      tick: 0,
      startedAt: now,
      finishedAt: null,
      lastStartedAt: now,
      scoreboard: this.createScoreboard()
    };

    this.intervalRef = setInterval(() => {
      this.processTick();
    }, 1000);

    const snapshot = this.getState();
    this.gateway.emitStarted(snapshot);
    return snapshot;
  }

  private processTick(): void {
    if (this.state.status !== "running") {
      return;
    }

    this.state.tick += 1;
    const { team, scoreboard } = this.addRandomGoal();
    const goalEvent: GoalEvent = {
      tick: this.state.tick,
      team,
      scoreboard: this.cloneScoreboard(scoreboard)
    };
    this.gateway.emitGoal(goalEvent);

    if (this.state.tick >= SIMULATION_DURATION_SECONDS) {
      const result = this.finish("automatic");
      this.gateway.emitFinished(result);
    }
  }

  private finish(reason: "manual" | "automatic"): FinishResult {
    this.clearIntervalIfNeeded();
    this.state.status = "finished";
    this.state.finishedAt = Date.now();

    return {
      reason,
      state: this.getState()
    };
  }

  private addRandomGoal(): { team: string; scoreboard: MatchScore[] } {
    const teams = this.state.scoreboard.flatMap((match) => [
      { match, side: "home" as const },
      { match, side: "away" as const }
    ]);
    const index = Math.floor(Math.random() * teams.length);
    const picked = teams[index];
    if (picked.side === "home") {
      picked.match.homeTeam.goals += 1;
      return { team: picked.match.homeTeam.team, scoreboard: this.state.scoreboard };
    }
    picked.match.awayTeam.goals += 1;
    return { team: picked.match.awayTeam.team, scoreboard: this.state.scoreboard };
  }

  private createDefaultState(): SimulationState {
    return {
      name: null,
      status: "idle",
      tick: 0,
      startedAt: null,
      finishedAt: null,
      lastStartedAt: null,
      scoreboard: this.createScoreboard()
    };
  }

  private createScoreboard(): MatchScore[] {
    return this.fixtures.map(([home, away]) => ({
      homeTeam: { team: home, goals: 0 },
      awayTeam: { team: away, goals: 0 }
    }));
  }

  private clearIntervalIfNeeded(): void {
    if (this.intervalRef !== null) {
      clearInterval(this.intervalRef);
      this.intervalRef = null;
    }
  }

  private cloneState(state: SimulationState): SimulationState {
    return {
      ...state,
      scoreboard: this.cloneScoreboard(state.scoreboard)
    };
  }

  private cloneScoreboard(scoreboard: MatchScore[]): MatchScore[] {
    return scoreboard.map((match) => ({
      homeTeam: { ...match.homeTeam },
      awayTeam: { ...match.awayTeam }
    }));
  }
}
