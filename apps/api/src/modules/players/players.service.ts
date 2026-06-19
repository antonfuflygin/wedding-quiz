import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Player } from '../../entities';

@Injectable()
export class PlayersService {
  constructor(
    @InjectRepository(Player)
    private readonly playerRepo: Repository<Player>,
  ) {}

  async findBySession(sessionId: string): Promise<Player[]> {
    return this.playerRepo.find({
      where: { sessionId },
      order: { joinedAt: 'ASC' },
    });
  }

  async findById(id: string): Promise<Player | null> {
    return this.playerRepo.findOne({ where: { id } });
  }

  async save(player: Player): Promise<Player> {
    return this.playerRepo.save(player);
  }

  async create(sessionId: string, username: string, socketId: string): Promise<Player> {
    const player = this.playerRepo.create({ sessionId, username, socketId });
    return this.playerRepo.save(player);
  }
}
