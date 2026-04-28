import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { io, Socket } from "socket.io-client";
import { AppModule } from "../src/app.module";

describe("Simulation API (e2e)", () => {
  let app: INestApplication;
  let httpServer: any;
  let baseUrl: string;
  let socket: Socket;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true
      })
    );
    await app.listen(0);

    httpServer = app.getHttpServer();
    const addr = app.getHttpServer().address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
    socket = io(baseUrl, { transports: ["websocket"] });
    await new Promise<void>((resolve) => {
      socket.on("connect", () => resolve());
    });
  });

  afterAll(async () => {
    socket.disconnect();
    await app.close();
  });

  it("validates simulation name", async () => {
    await request(httpServer).post("/simulation/start").send({ name: "abc" }).expect(400);
  });

  it("starts simulation and emits started event", async () => {
    const startedEvent = once(socket, "simulation.started");
    const response = await request(httpServer)
      .post("/simulation/start")
      .send({ name: "Katar 2023" })
      .expect(201);

    expect(response.body.status).toBe("running");
    const payload = await startedEvent;
    expect(payload.name).toBe("Katar 2023");
  });

  it("manually finishes simulation and emits finish event", async () => {
    await waitForMs(1200);
    const finishedEvent = once(socket, "simulation.finished");
    const response = await request(httpServer).post("/simulation/finish").send({}).expect(201);

    expect(response.body.reason).toBe("manual");
    const payload = await finishedEvent;
    expect(payload.reason).toBe("manual");
  });

  it("restarts finished simulation with reset scores", async () => {
    const restartedEvent = once(socket, "simulation.restarted");
    const response = await request(httpServer).post("/simulation/restart").send({}).expect(201);

    const goals = totalGoals(response.body.scoreboard);
    expect(goals).toBe(0);
    const payload = await restartedEvent;
    expect(payload.status).toBe("running");
  });
});

function once(socket: Socket, eventName: string): Promise<any> {
  return new Promise((resolve) => {
    socket.once(eventName, (payload) => resolve(payload));
  });
}

function waitForMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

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
