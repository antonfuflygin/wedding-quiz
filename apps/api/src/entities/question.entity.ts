import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Answer } from './answer.entity';
import { Round } from './round.entity';

@Entity('questions')
export class Question {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'round_id', type: 'uuid' })
  roundId!: string;

  @ManyToOne(() => Round, (round) => round.questions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'round_id' })
  round!: Round;

  @Column({ type: 'text' })
  text!: string;

  @Column({ type: 'int' })
  order!: number;

  @Column({ name: 'duration_seconds', type: 'int', default: 30 })
  durationSeconds!: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @OneToMany(() => Answer, (answer) => answer.question)
  answers!: Answer[];
}
