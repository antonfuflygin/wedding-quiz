import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { QuestionType } from '@wedding-quiz/shared';
import { QuestionOptionInputDto } from './question-option-input.dto';

export class UpdateQuestionDto {
  @IsString()
  @MinLength(1)
  @IsOptional()
  text?: string;

  @IsEnum(QuestionType)
  @IsOptional()
  type?: QuestionType;

  @IsString()
  @IsOptional()
  imageUrl?: string | null;

  @ValidateIf((dto: UpdateQuestionDto) => dto.imageUrl != null && dto.imageUrl !== '')
  @IsBoolean()
  @IsOptional()
  hideTextFromPlayers?: boolean;

  @IsInt()
  @Min(5)
  @Max(300)
  @IsOptional()
  durationSeconds?: number;

  @ValidateNested({ each: true })
  @Type(() => QuestionOptionInputDto)
  @IsOptional()
  options?: QuestionOptionInputDto[];
}
