import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { nanoid } from 'nanoid';
import { EntitySessionStatus, QuizSession } from '../../entities';

@Injectable()
export class SessionsService {
  constructor(
    @InjectRepository(QuizSession)
    private readonly sessionRepo: Repository<QuizSession>,
  ) {}

  async create(): Promise<QuizSession> {
    const session = this.sessionRepo.create({
      slug: nanoid(8),
      status: EntitySessionStatus.WAITING,
    });
    return this.sessionRepo.save(session);
  }

  async findBySlug(slug: string): Promise<QuizSession | null> {
    return this.sessionRepo.findOne({ where: { slug } });
  }

  async findById(id: string): Promise<QuizSession | null> {
    return this.sessionRepo.findOne({ where: { id } });
  }

  async findBySlugOrFail(slug: string): Promise<QuizSession> {
    const session = await this.findBySlug(slug);
    if (!session) {
      throw new Error('SESSION_NOT_FOUND');
    }
    return session;
  }

  async save(session: QuizSession): Promise<QuizSession> {
    return this.sessionRepo.save(session);
  }

  async findAllExceptSlug(slug: string): Promise<QuizSession[]> {
    return this.sessionRepo.find({ where: { slug: Not(slug) } });
  }

  async deleteExceptSlug(slug: string): Promise<number> {
    const result = await this.sessionRepo.delete({ slug: Not(slug) });
    return result.affected ?? 0;
  }
}
