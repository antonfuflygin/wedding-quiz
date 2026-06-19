import { IsInt, IsOptional, IsString, Max, Min, MinLength } from 'class-validator';

export class UpdateQuestionDto {
  @IsString()
  @MinLength(1)
  @IsOptional()
  text?: string;

  @IsInt()
  @Min(5)
  @Max(300)
  @IsOptional()
  durationSeconds?: number;
}
