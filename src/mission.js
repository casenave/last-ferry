// Mission definitions & state (independent of input and rendering).
// Shaped so later missions (e.g. the ferry delivery) can be added by
// extending MISSION_DEFS and swapping the current mission id.

export const MISSION_DEFS = [
  {
    id: 'last-delivery',
    title: 'The Last Delivery',
    dispatcher: { id: 'dispatcher', x: -42, z: -26, name: 'Dispatcher' },
    recipient: {
      id: 'market-recipient', x: 42, z: -14, name: 'Market Recipient',
      line: 'The last delivery... the shopkeeper across the lane is about to lose their stall. Something is up — come over, quick.',
    },
    lines: {
      accept: 'Parcel sealed and taped. Off to the covered market — the stalls close soon, and I need you back before the ferry.',
      alreadyCarrying: 'Already carrying it — keep your head down.',
      notStarted: 'No delivery is in progress — talk to the dispatcher near the garage first.',
      mustBeOnFoot: 'Right — this part happens on foot.',
      acceptFromCar: 'You cannot hand over a parcel from the car — get out and walk the last stretch.',
      started: 'Parcel in hand — off to the covered market.',
    },
    objective: {
      available: 'Accept the delivery with the garage dispatcher',
      carrying: 'Carry the parcel to the market recipient',
      complete: 'Delivery complete!',
    },
  },
];

// Module-level mission state. Mutated only through the guards below.
export const mission = { id: 'last-delivery', state: 'available' };
// 'available' | 'carrying' | 'complete'

export function getMissionDef(id) {
  return MISSION_DEFS.find((m) => m.id === id) || null;
}

export function getCurrentDef() {
  return getMissionDef(mission.id);
}

// One press, one transition. Guards prevent re-transitions.
export function startDeliveryJob() {
  if (mission.state !== 'available') return { ok: false, reason: 'already-started' };
  mission.state = 'carrying';
  return { ok: true, reason: 'started' };
}

export function completeDelivery() {
  if (mission.state !== 'carrying') return { ok: false, reason: 'not-carrying' };
  mission.state = 'complete';
  return { ok: true, reason: 'complete' };
}

export function resetMissionState() {
  mission.state = 'available';
}
