import { Round } from '../entities/round.entity';

export interface IRoundRepository {
  findById(id: string): Promise<Round | null>;
  findCurrent(): Promise<Round | null>;
  findHistory(
    page: number,
    limit: number,
  ): Promise<{ rounds: Round[]; total: number }>;
  save(round: Round): Promise<Round>;
  update(round: Round): Promise<Round>;
}

export const ROUND_REPOSITORY = Symbol('IRoundRepository');
