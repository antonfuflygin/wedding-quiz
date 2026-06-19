import { IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';

export class CreateQuestionDto {
  @IsUUID()
  roundId!: string;

  @IsString()
  @IsNotEmpty()
  text!: string;

  @IsInt()
  @Min(5)
  @Max(300)
  @IsOptional()
  durationSeconds?: number;
}
