import { IsInt, IsOptional, Min } from 'class-validator';

export class UpdateAnswerScoreDto {
  @IsOptional()
  @IsInt()
  @Min(0)
  score!: number | null;
}
