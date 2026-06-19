import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { QuizSession } from './quiz-session.entity';
import { Answer } from './answer.entity';

@Entity('players')
export class Player {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'session_id' })
  sessionId!: string;

  @Column({ length: 50 })
  username!: string;

  @Column({ name: 'socket_id', type: 'varchar', length: 100, nullable: true })
  socketId!: string | null;

  @CreateDateColumn({ name: 'joined_at' })
  joinedAt!: Date;

  @ManyToOne(() => QuizSession, (session) => session.players, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'session_id' })
  session!: QuizSession;

  @OneToMany(() => Answer, (answer) => answer.player)
  answers!: Answer[];
}
