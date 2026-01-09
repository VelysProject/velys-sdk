export class VelysError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'VelysError';
  }
}
