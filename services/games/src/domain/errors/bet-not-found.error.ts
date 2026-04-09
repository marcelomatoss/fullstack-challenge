export class BetNotFoundError extends Error {
  constructor(message = 'Bet not found') {
    super(message);
    this.name = 'BetNotFoundError';
  }
}
