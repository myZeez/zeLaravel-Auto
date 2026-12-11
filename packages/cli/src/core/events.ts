export type LifecycleEventName =
  | "before_validate"
  | "after_validate"
  | "before_install"
  | "after_install"
  | "before_remove"
  | "after_remove"
  | "transaction_committed"
  | "transaction_rolled_back";

export interface LifecycleEventPayload {
  event: LifecycleEventName;
  inventoryId?: string;
  timestamp: string;
  data?: Record<string, unknown>;
}

export type LifecycleListener = (payload: LifecycleEventPayload) => void | Promise<void>;

export class EventBus {
  private readonly listeners = new Map<LifecycleEventName, Set<LifecycleListener>>();

  public on(event: LifecycleEventName, listener: LifecycleListener): () => void {
    const existing = this.listeners.get(event) ?? new Set<LifecycleListener>();
    existing.add(listener);
    this.listeners.set(event, existing);
    return () => {
      existing.delete(listener);
    };
  }

  public async emit(
    event: LifecycleEventName,
    inventoryId?: string,
    data?: Record<string, unknown>
  ): Promise<void> {
    const handlers = this.listeners.get(event);
    if (!handlers || handlers.size === 0) return;

    const payload: LifecycleEventPayload = {
      event,
      inventoryId,
      timestamp: new Date().toISOString(),
      data,
    };

    for (const handler of handlers) {
      await handler(payload);
    }
  }
}
