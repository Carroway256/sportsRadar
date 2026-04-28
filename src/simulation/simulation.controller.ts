import { Body, Controller, Get, Post } from "@nestjs/common";
import { StartSimulationDto } from "./dto/start-simulation.dto";
import { SimulationService } from "./simulation.service";
import { FinishResult, SimulationState } from "./types/simulation.types";

@Controller("simulation")
export class SimulationController {
  constructor(private readonly simulationService: SimulationService) {}

  @Post("start")
  start(@Body() dto: StartSimulationDto): SimulationState {
    return this.simulationService.start(dto.name);
  }

  @Post("finish")
  finish(): FinishResult {
    return this.simulationService.finishManually();
  }

  @Post("restart")
  restart(): SimulationState {
    return this.simulationService.restart();
  }

  @Get("state")
  state(): SimulationState {
    return this.simulationService.getState();
  }
}
