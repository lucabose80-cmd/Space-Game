import './ui/styles.css';
import { GoldenRoomScene } from './scenes/GoldenRoomScene.ts';

async function bootstrap(): Promise<void> {
  const rootEl = document.getElementById('game-root');
  const pixiRootEl = document.getElementById('pixi-root');
  const bootErrorEl = document.getElementById('boot-error');

  if (!rootEl || !pixiRootEl) {
    throw new Error('STARLIGHTER: #game-root oder #pixi-root fehlt im DOM.');
  }

  try {
    const scene = new GoldenRoomScene();
    await scene.start(rootEl, pixiRootEl);
  } catch (err) {
    console.error('[STARLIGHTER Boot Error]', err);
    if (bootErrorEl) {
      bootErrorEl.hidden = false;
      bootErrorEl.textContent = `Engine-Start fehlgeschlagen: ${err instanceof Error ? err.message : String(err)}`;
    }
  }
}

void bootstrap();
