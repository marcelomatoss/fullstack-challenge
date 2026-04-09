export class RoundNotInBettingPhaseError extends Error {
  constructor(message = 'Round is not in betting phase') {
    super(message);
    this.name = 'RoundNotInBettingPhaseError';
  }
}
