import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('admins')
export class Admin {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 100 })
  username!: string;

  @Column({ name: 'code_hash', type: 'varchar', length: 255, nullable: true })
  codeHash!: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
