import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { QuestionType } from '@wedding-quiz/shared';
import {
  EntityQuestionType,
  EntitySessionStatus,
  Question,
  QuestionOption,
  QuizSession,
} from '../../entities';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { RoundsService } from '../rounds/rounds.service';
import { toQuestionDto } from '../../common/mappers';

@Injectable()
export class QuestionsService {
  constructor(
    @InjectRepository(Question)
    private readonly questionRepo: Repository<Question>,
    @InjectRepository(QuestionOption)
    private readonly optionRepo: Repository<QuestionOption>,
    @InjectRepository(QuizSession)
    private readonly sessionRepo: Repository<QuizSession>,
    private readonly roundsService: RoundsService,
  ) {}

  async findAll(): Promise<Question[]> {
    return this.questionRepo.find({
      relations: ['options'],
      order: { order: 'ASC' },
    });
  }

  async findById(id: string): Promise<Question | null> {
    return this.questionRepo.findOne({
      where: { id },
      relations: ['options'],
    });
  }

  async create(dto: CreateQuestionDto): Promise<ReturnType<typeof toQuestionDto>> {
    await this.roundsService.findByIdOrThrow(dto.roundId);

    const type = dto.type ?? QuestionType.TEXT;
    const optionTexts = this.normalizeOptionTexts(type, dto.options);
    const imageUrl = this.normalizeImageUrl(dto.imageUrl);

    const count = await this.questionRepo.count({ where: { roundId: dto.roundId } });
    const question = this.questionRepo.create({
      roundId: dto.roundId,
      text: dto.text.trim(),
      type: type as unknown as EntityQuestionType,
      imageUrl,
      hideTextFromPlayers: imageUrl ? (dto.hideTextFromPlayers ?? false) : false,
      order: count + 1,
      durationSeconds: dto.durationSeconds ?? 30,
      options: optionTexts.map((text, index) =>
        this.optionRepo.create({ text, order: index + 1 }),
      ),
    });

    const saved = await this.questionRepo.save(question);
    return toQuestionDto(await this.findByIdOrThrow(saved.id));
  }

  async update(id: string, dto: UpdateQuestionDto): Promise<ReturnType<typeof toQuestionDto>> {
    const question = await this.findByIdOrThrow(id);
    await this.ensureQuestionNotActive(id);

    if (dto.text !== undefined) {
      question.text = dto.text.trim();
    }
    if (dto.durationSeconds !== undefined) {
      question.durationSeconds = dto.durationSeconds;
    }

    if (dto.imageUrl !== undefined) {
      question.imageUrl = this.normalizeImageUrl(dto.imageUrl);
      if (!question.imageUrl) {
        question.hideTextFromPlayers = false;
      } else if (dto.hideTextFromPlayers !== undefined) {
        question.hideTextFromPlayers = dto.hideTextFromPlayers;
      }
    } else if (dto.hideTextFromPlayers !== undefined && question.imageUrl) {
      question.hideTextFromPlayers = dto.hideTextFromPlayers;
    }

    const nextType = (dto.type ?? question.type) as EntityQuestionType;
    if (dto.type !== undefined) {
      question.type = nextType;
    }

    if (dto.type !== undefined || dto.options !== undefined) {
      const optionTexts = this.normalizeOptionTexts(
        nextType as unknown as QuestionType,
        dto.options,
        question.options,
      );
      await this.optionRepo.delete({ questionId: id });
      question.options = optionTexts.map((text, index) =>
        this.optionRepo.create({ text, order: index + 1, questionId: id }),
      );
    } else if (nextType === EntityQuestionType.TEXT && question.options?.length) {
      await this.optionRepo.delete({ questionId: id });
      question.options = [];
    }

    await this.questionRepo.save(question);
    return toQuestionDto(await this.findByIdOrThrow(id));
  }

  async delete(id: string): Promise<void> {
    const question = await this.findByIdOrThrow(id);
    await this.ensureQuestionNotActive(id);

    const roundId = question.roundId;
    await this.questionRepo.delete(id);
    await this.renumberOrders(roundId);
  }

  private normalizeImageUrl(imageUrl?: string | null): string | null {
    if (imageUrl == null) return null;
    const trimmed = imageUrl.trim();
    return trimmed || null;
  }

  private normalizeOptionTexts(
    type: QuestionType,
    options?: { text: string }[],
    existing: QuestionOption[] = [],
  ): string[] {
    if (type === QuestionType.TEXT) {
      return [];
    }

    const source = options ?? existing.map((option) => ({ text: option.text }));
    const trimmed = source.map((option) => option.text.trim()).filter(Boolean);
    if (trimmed.length < 2) {
      throw new BadRequestException('Choice questions need at least 2 options');
    }
    return trimmed;
  }

  private async findByIdOrThrow(id: string): Promise<Question> {
    const question = await this.findById(id);
    if (!question) {
      throw new NotFoundException('Question not found');
    }
    return question;
  }

  private async ensureQuestionNotActive(questionId: string): Promise<void> {
    const active = await this.sessionRepo.count({
      where: {
        currentQuestionId: questionId,
        status: EntitySessionStatus.ACTIVE,
      },
    });
    if (active > 0) {
      throw new BadRequestException('Cannot modify question while it is active');
    }
  }

  private async renumberOrders(roundId: string): Promise<void> {
    const questions = await this.questionRepo.find({
      where: { roundId },
      order: { order: 'ASC' },
    });
    for (let i = 0; i < questions.length; i++) {
      const expectedOrder = i + 1;
      if (questions[i].order !== expectedOrder) {
        questions[i].order = expectedOrder;
        await this.questionRepo.save(questions[i]);
      }
    }
  }
}
