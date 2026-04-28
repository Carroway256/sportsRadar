import { BadRequestException } from "@nestjs/common";
import { SimulationGateway } from "../src/simulation/simulation.gateway";
import { SimulationService } from "../src/simulation/simulation.service";

describe("SimulationService", () => {
  let service: SimulationService;
  let gateway: jest.Mocked<SimulationGateway>;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
    gateway = {
      server: undefined as never,
      emitStarted: jest.fn(),
      emitGoal: jest.fn(),
      emitFinished: jest.fn(),
      emitRestarted: jest.fn()
    };
    service = new SimulationService(gateway);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("starts simulation with default fixtures", () => {
    const state = service.start("Katar 2023");

    expect(state.status).toBe("running");
    expect(state.scoreboard).toHaveLength(3);
    expect(gateway.emitStarted).toHaveBeenCalledTimes(1);
  });

  it("enforces start cooldown for 5 seconds", () => {
    service.start("Katar 2023");
    service.finishManually();

    expect(() => service.start("Katar 2024")).toThrow(BadRequestException);
    jest.advanceTimersByTime(5000);
    expect(() => service.start("Katar 2024")).not.toThrow();
  });

  it("emits exactly 9 goals in 9 seconds and auto-finishes", () => {
    service.start("Katar 2023");
    jest.advanceTimersByTime(9000);

    expect(gateway.emitGoal).toHaveBeenCalledTimes(9);
    expect(gateway.emitFinished).toHaveBeenCalledTimes(1);

    const state = service.getState();
    expect(state.status).toBe("finished");
    expect(totalGoals(state.scoreboard)).toBe(9);
  });

  it("can be manually finished before 9 seconds", () => {
    service.start("Katar 2023");
    jest.advanceTimersByTime(3000);

    const result = service.finishManually();

    expect(result.reason).toBe("manual");
    expect(gateway.emitFinished).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(6000);
    expect(gateway.emitGoal).toHaveBeenCalledTimes(3);
  });

  it("restarts after finish and resets scores", () => {
    service.start("Katar 2023");
    jest.advanceTimersByTime(3000);
    service.finishManually();

    const restarted = service.restart();
    expect(restarted.status).toBe("running");
    expect(totalGoals(restarted.scoreboard)).toBe(0);
    expect(gateway.emitRestarted).toHaveBeenCalledTimes(1);
  });
});

function totalGoals(
  scoreboard: Array<{
    homeTeam: { goals: number };
    awayTeam: { goals: number };
  }>
): number {
  return scoreboard.reduce(
    (sum, match) => sum + match.homeTeam.goals + match.awayTeam.goals,
    0
  );
}
