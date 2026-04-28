import { WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { Server } from "socket.io";
import { FinishResult, GoalEvent, SimulationState } from "./types/simulation.types";

@WebSocketGateway({
  cors: {
    origin: "*"
  }
})
export class SimulationGateway {
  @WebSocketServer()
  server!: Server;

  emitStarted(state: SimulationState): void {
    this.server.emit("simulation.started", state);
  }

  emitGoal(event: GoalEvent): void {
    this.server.emit("simulation.goal", event);
  }

  emitFinished(result: FinishResult): void {
    this.server.emit("simulation.finished", result);
  }

  emitRestarted(state: SimulationState): void {
    this.server.emit("simulation.restarted", state);
  }
}
