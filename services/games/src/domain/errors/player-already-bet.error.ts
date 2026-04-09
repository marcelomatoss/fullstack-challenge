export class PlayerAlreadyBetError extends Error {
  constructor(message = 'Player already placed a bet in this round') {
    super(message);
    this.name = 'PlayerAlreadyBetError';
  }
}
