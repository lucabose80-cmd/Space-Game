type LoadingScheduler = Pick<Window, 'setTimeout' | 'clearTimeout'>;

const REVEAL_AFTER_MS = 120;

/** Shows the loading artwork only when the real startup preload takes noticeable time. */
export class StartupLoadingScreen {
  private readonly root: HTMLElement;
  private readonly message: HTMLElement;
  private readonly continueButton: HTMLButtonElement;
  private readonly scheduler: LoadingScheduler;
  private revealTimer: number | null = null;

  constructor(root: HTMLElement, scheduler: LoadingScheduler = window) {
    this.root = root;
    this.scheduler = scheduler;
    const message = root.querySelector<HTMLElement>('[data-loading-message]');
    const continueButton = root.querySelector<HTMLButtonElement>('[data-loading-continue]');
    if (!message || !continueButton) {
      throw new Error('Loading screen markup is missing its status or fallback button.');
    }
    this.message = message;
    this.continueButton = continueButton;
    this.continueButton.addEventListener('click', this.continueWithFallback);
  }

  public begin(): void {
    this.cancelReveal();
    this.root.dataset.state = 'loading';
    this.root.setAttribute('aria-busy', 'true');
    this.root.classList.remove('has-error');
    this.continueButton.hidden = true;
    this.message.textContent = 'Spielgrafiken werden vorbereitet …';
    this.root.hidden = true;
    this.revealTimer = this.scheduler.setTimeout(() => {
      this.revealTimer = null;
      if (this.root.dataset.state === 'loading') this.root.hidden = false;
    }, REVEAL_AFTER_MS);
  }

  public complete(): void {
    this.cancelReveal();
    this.root.dataset.state = 'complete';
    this.root.setAttribute('aria-busy', 'false');
    this.root.hidden = true;
  }

  public fail(): void {
    this.cancelReveal();
    this.root.dataset.state = 'error';
    this.root.setAttribute('aria-busy', 'false');
    this.root.classList.add('has-error');
    this.message.textContent =
      'Die Grafiken konnten nicht vollständig geladen werden. Du kannst mit den vorhandenen Ersatzdarstellungen fortfahren.';
    this.continueButton.hidden = false;
    this.root.hidden = false;
  }

  private readonly continueWithFallback = (): void => {
    if (this.root.dataset.state !== 'error') return;
    this.root.dataset.state = 'continued';
    this.root.hidden = true;
  };

  private cancelReveal(): void {
    if (this.revealTimer === null) return;
    this.scheduler.clearTimeout(this.revealTimer);
    this.revealTimer = null;
  }
}
