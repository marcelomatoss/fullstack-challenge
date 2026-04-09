export class RoundNotInRunningPhaseError extends Error {
  constructor(message = 'Round is not in running phase') {
    super(message);
    this.name = 'RoundNotInRunningPhaseError';
  }
}
