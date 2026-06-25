import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { QuestionType } from '@wedding-quiz/shared';
import { QuestionOptionInputDto } from './question-option-input.dto';

export class CreateQuestionDto {
  @IsUUID()
  roundId!: string;

  @IsString()
  @IsNotEmpty()
  text!: string;

  @IsEnum(QuestionType)
  @IsOptional()
  type?: QuestionType;

  @IsString()
  @IsOptional()
  imageUrl?: string | null;

  @ValidateIf((dto: CreateQuestionDto) => dto.imageUrl != null && dto.imageUrl !== '')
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
