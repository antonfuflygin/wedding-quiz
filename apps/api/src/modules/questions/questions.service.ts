import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EntitySessionStatus, Question, QuizSession } from '../../entities';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { RoundsService } from '../rounds/rounds.service';

@Injectable()
export class QuestionsService {
  constructor(
    @InjectRepository(Question)
    private readonly questionRepo: Repository<Question>,
    @InjectRepository(QuizSession)
    private readonly sessionRepo: Repository<QuizSession>,
    private readonly roundsService: RoundsService,
  ) {}

  async findAll(): Promise<Question[]> {
    return this.questionRepo.find({ order: { order: 'ASC' } });
  }

  async findById(id: string): Promise<Question | null> {
    return this.questionRepo.findOne({ where: { id } });
  }

  async create(dto: CreateQuestionDto): Promise<Question> {
    await this.roundsService.findByIdOrThrow(dto.roundId);

    const count = await this.questionRepo.count({ where: { roundId: dto.roundId } });
    const question = this.questionRepo.create({
      roundId: dto.roundId,
      text: dto.text,
      order: count + 1,
      durationSeconds: dto.durationSeconds ?? 30,
    });
    return this.questionRepo.save(question);
  }

  async update(id: string, dto: UpdateQuestionDto): Promise<Question> {
    const question = await this.findByIdOrThrow(id);
    await this.ensureQuestionNotActive(id);

    if (dto.text !== undefined) {
      question.text = dto.text;
    }
    if (dto.durationSeconds !== undefined) {
      question.durationSeconds = dto.durationSeconds;
    }

    return this.questionRepo.save(question);
  }

  async delete(id: string): Promise<void> {
    const question = await this.findByIdOrThrow(id);
    await this.ensureQuestionNotActive(id);

    const roundId = question.roundId;
    await this.questionRepo.delete(id);
    await this.renumberOrders(roundId);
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
