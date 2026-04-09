export class InvalidBetAmountError extends Error {
  constructor(message = 'Invalid bet amount') {
    super(message);
    this.name = 'InvalidBetAmountError';
  }
}
