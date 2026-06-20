import { IsOptional, IsUUID } from 'class-validator';

export class SetActivePositionDto {
  @IsUUID()
  roundId!: string;

  @IsOptional()
  @IsUUID()
  questionId?: string;
}
