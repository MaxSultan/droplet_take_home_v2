export class Light<T extends string> {
  constructor(private stateValue: T) {}

  get state(): T {
    return this.stateValue;
  }

  updateState(next: T): void {
    this.stateValue = next;
  }
}
