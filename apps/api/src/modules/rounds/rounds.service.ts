import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EntitySessionStatus, Question, QuizSession, Round } from '../../entities';
import { CreateRoundDto } from './dto/create-round.dto';
import { UpdateRoundDto } from './dto/update-round.dto';
import { toQuestionDto, toRoundDto, toRoundWithQuestionsDto } from '../../common/mappers';

@Injectable()
export class RoundsService {
  constructor(
    @InjectRepository(Round)
    private readonly roundRepo: Repository<Round>,
    @InjectRepository(Question)
    private readonly questionRepo: Repository<Question>,
    @InjectRepository(QuizSession)
    private readonly sessionRepo: Repository<QuizSession>,
  ) {}

  async findAllWithQuestions() {
    const rounds = await this.roundRepo.find({ order: { order: 'ASC' } });
    const questions = await this.questionRepo.find({
      relations: ['options'],
      order: { order: 'ASC' },
    });
    return rounds.map((round) => toRoundWithQuestionsDto(round, questions));
  }

  async findAll(): Promise<Round[]> {
    return this.roundRepo.find({ order: { order: 'ASC' } });
  }

  async findById(id: string): Promise<Round | null> {
    return this.roundRepo.findOne({ where: { id } });
  }

  async findByIdOrThrow(id: string): Promise<Round> {
    const round = await this.findById(id);
    if (!round) {
      throw new NotFoundException('Round not found');
    }
    return round;
  }

  async countWithQuestions(): Promise<number> {
    const rounds = await this.findAllWithQuestions();
    return rounds.filter((round) => round.questions.length > 0).length;
  }

  async create(dto: CreateRoundDto): Promise<Round> {
    const count = await this.roundRepo.count();
    const round = this.roundRepo.create({
      title: dto.title.trim(),
      order: count + 1,
    });
    return this.roundRepo.save(round);
  }

  async update(id: string, dto: UpdateRoundDto): Promise<Round> {
    const round = await this.findByIdOrThrow(id);
    await this.ensureRoundNotActive(id);

    if (dto.title !== undefined) {
      round.title = dto.title.trim();
    }

    return this.roundRepo.save(round);
  }

  async delete(id: string): Promise<void> {
    await this.findByIdOrThrow(id);
    await this.ensureRoundNotActive(id);

    await this.roundRepo.delete(id);
    await this.renumberOrders();
  }

  async findQuestionsByRound(roundId: string): Promise<Question[]> {
    return this.questionRepo.find({
      where: { roundId },
      relations: ['options'],
      order: { order: 'ASC' },
    });
  }

  toRoundDto(round: Round) {
    return toRoundDto(round);
  }

  async getQuestionsDtosByRound(roundId: string) {
    const questions = await this.findQuestionsByRound(roundId);
    return questions.map(toQuestionDto);
  }

  private async ensureRoundNotActive(roundId: string): Promise<void> {
    const active = await this.sessionRepo.count({
      where: {
        currentRoundId: roundId,
        status: EntitySessionStatus.ACTIVE,
      },
    });
    if (active > 0) {
      throw new BadRequestException('Cannot modify round while it is active');
    }
  }

  private async renumberOrders(): Promise<void> {
    const rounds = await this.findAll();
    for (let i = 0; i < rounds.length; i++) {
      const expectedOrder = i + 1;
      if (rounds[i].order !== expectedOrder) {
        rounds[i].order = expectedOrder;
        await this.roundRepo.save(rounds[i]);
      }
    }
  }
}
