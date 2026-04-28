import { Module } from "@nestjs/common";
import { SimulationController } from "./simulation.controller";
import { SimulationGateway } from "./simulation.gateway";
import { SimulationService } from "./simulation.service";

@Module({
  controllers: [SimulationController],
  providers: [SimulationService, SimulationGateway],
  exports: [SimulationService]
})
export class SimulationModule {}
