import type { ReactiveController, ReactiveControllerHost } from 'lit';

/**
 * Hides a live region's content for one frame, then shows it, so screen readers announce it.
 * Revealing content inside a live region that already exists is announced; inserting a region
 * with its content already in it generally isn't (alert.spec.md decision D). Shared by Alert and
 * Toast (toast.spec.md decision C).
 *
 * The host renders its live content `hidden` while `concealed` is true. `reveal()` starts a new
 * reveal and supersedes any pending one; disconnecting the host ends it, so content is never left
 * hidden.
 */
export class LiveRevealController implements ReactiveController {
  /** Whether the content is hidden for a reveal. */
  concealed = false;

  /** Increments with each reveal, so an older pending frame doesn't end a newer one. */
  private revealId = 0;

  constructor(private readonly host: ReactiveControllerHost) {
    host.addController(this);
  }

  /** Hides the content, renders that, and shows it again a frame later (two frames in all). */
  reveal(): void {
    const id = ++this.revealId;
    this.set(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (id === this.revealId) this.set(false);
      });
    });
  }

  /** Ends any pending reveal and shows the content. */
  cancel(): void {
    this.revealId++;
    this.set(false);
  }

  hostDisconnected(): void {
    this.cancel();
  }

  private set(concealed: boolean): void {
    if (this.concealed === concealed) return;
    this.concealed = concealed;
    this.host.requestUpdate();
  }
}
