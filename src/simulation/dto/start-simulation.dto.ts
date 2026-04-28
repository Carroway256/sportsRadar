import { Matches, MaxLength, MinLength } from "class-validator";

export class StartSimulationDto {
  @MinLength(8)
  @MaxLength(30)
  @Matches(/^[A-Za-z0-9\s]+$/, {
    message: "name can contain only letters, digits and whitespace"
  })
  name!: string;
}
