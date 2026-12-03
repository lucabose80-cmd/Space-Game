// 2.2.1: Geheimschlucht – sichtbarer Sturz im Ausgangsraum, dann Absturz + Aufstehen im Unterdeck, kein Schaden
import { EventBus } from '../../src/core/EventBus';
import { GoldenRoomSim } from '../../src/core/GoldenRoomSim';

const errs: string[] = [];
let found = false;
for (let seed = 0; seed < 40 && !found; seed++) {
  const sim = new GoldenRoomSim(new EventBus());
  const any = sim as unknown as { enterRoom(id: string, d: string): void; startPitFall(c: unknown, p: unknown): void; getCurrentNode(): { secretPitIndex: number | null } };
  if (seed) (sim as unknown as { newSeedFloor(): void }).newSeedFloor();
  const s = sim.state;
  const host = Object.values(s.floor.rooms).find((r) => r && r.secretPitIndex !== null && r.secretSubDeckId);
  if (!host) continue;
  found = true;
  any.enterRoom(host.id, 'north');
  for (let i = 0; i < 40; i++) sim.step({ moveX: 0, moveY: 0 } as never);
  s.floor.exitSequence = null;
  const pit = s.room.pits[host.secretPitIndex!];
  const hp0 = s.captain.hp;
  any.startPitFall(s.captain, pit);
  const idle = { moveX: 0, moveY: 0, attackPressed: false, dashPressed: false, shieldHeld: false, shieldJustPressed: false, stimPressed: false, swapWeaponPressed: false, interactPressed: false };
  let t = 0, sawFall = 0, sawDrop = false, sawGetup = false;
  while (t < 400) {
    sim.step(idle as never); t++;
    if (s.captain.action === 'fall' && s.floor.currentRoomId === host.id) sawFall++;
    if (s.floor.currentRoomId === host.secretSubDeckId) {
      if (s.floor.exitSequence?.phase === 'sink') sawDrop = true;
      if (s.floor.exitSequence?.phase === 'getup') sawGetup = true;
      if (sawGetup && !s.floor.exitSequence) break;
    }
  }
  if (sawFall < 20) errs.push('kein sichtbarer Sturz im Ausgangsraum: ' + sawFall);
  if (s.floor.currentRoomId !== host.secretSubDeckId) errs.push('nicht im Unterdeck');
  if (!sawDrop || !sawGetup) errs.push(`Landung fehlt drop=${sawDrop} getup=${sawGetup}`);
  if (s.floor.exitSequence) errs.push('Sequenz endet nicht');
  if (s.captain.hp !== hp0) errs.push('Schaden beim Geheimfall');
  if (!host.secretDiscovered) errs.push('nicht als entdeckt markiert');
  console.log(`seed ${seed}: Sturz ${sawFall} Ticks, gesamt ${t} Ticks, Captain ${Math.round(s.captain.x)},${Math.round(s.captain.y)}`);
}
if (!found) errs.push('kein Raum mit Geheimschlucht gefunden');
if (errs.length) { console.error('FAIL', errs); process.exit(1); }
console.log('OK secret_fall');
