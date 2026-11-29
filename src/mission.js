// Campaign definition & state. The first delivery mission is preserved
// unchanged (guards, one-press transitions); Mission 2 (The Closed Road) and
// Mission 3 (The Last Ferry) chain on top.
import { setRoadClosure } from './world.js';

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
  {
    id: 'closed-road',
    title: 'The Closed Road',
    recipient: {
      id: 'market-recipient', x: 42, z: -14, name: 'Market Recipient',
      line: 'The direct road is closed — go around the lane through the market. The shopkeeper stalls it just past the lane, just before it goes dark.',
    },
    shopkeeper: {
      id: 'shopkeeper', x: 46, z: 10, name: 'Shopkeeper',
      line: '',
    },
    lines: {
      ask: 'The main lane is closed off by construction — head along the market lane and take the turn to the shopkeeper stall. Don’t linger; the market crowd is spreading.',
      reveal: 'These are the dock leases and the safety review — everything is there. The market representative is waiting at the terminal to put it in the public record; the clerk handles the ferry. You’re the one with the documents, so go.',
      alreadyDone: 'Just leave the documents — the shopkeeper is gone.',
      notNear: 'The stall is up the lane — not close enough yet.',
    },
    objective: {
      available: 'Ask the market recipient for the shopkeeper',
      carrying: 'Find the shopkeeper before the stall closes',
      complete: 'Documents found — last ferry ahead',
    },
  },
  {
    id: 'last-ferry',
    title: 'The Last Ferry',
    clerk: { id: 'ferry-clerk', x: -4, z: 40, name: 'Ferry Clerk' },
    representative: { id: 'market-representative', x: 7, z: 42, name: 'Market Representative' },
    lines: {
      clerkAsked: 'The clerk will submit the documents before departure — you have until the first ferry crosses.',
      repAsked: 'The representative will use the documents to demand a public hearing — it’s worth more to the market.',
      notNear: 'Find a clerk or the market representative at the terminal.',
    },
    objective: {
      available: 'Hand the documents to a clerk or the representative',
      complete: 'Ferry departing...',
    },
    epilogues: {
      clerk: 'The ferry clerk takes the documents and hands them to the ferry master before the first ferry crosses. The news spreads in slow motion — the dock lease is a public matter, the stalls are slated and the market crowds look around. When the ferry leaves, it does not come back empty.',
      representative: 'The market representative pins the documents to his jacket and heads for the public hall. The market crowds gather; the ferry master watches him from the terminal. By the time the first ferry crosses, the hearing has begun and the stalls will no longer be closed.',
    },
  },
];

// Module-level campaign state. Mutated only through the guards below.
export const mission = {
  index: 0,
  id: MISSION_DEFS[0].id,
  state: 'available',          // 'available' | 'carrying' | 'complete'
  done: false,
  epilogue: null,              // null | 'clerk' | 'representative'
};

export function getMissionDef(id) {
  return MISSION_DEFS.find((m) => m.id === id) || null;
}

export function getCurrentDef() {
  return MISSION_DEFS[mission.index];
}

// Missions 1 & 2 use the same shape: available -> carrying -> complete.
export function startDeliveryJob() {
  if (mission.state !== 'available' || mission.id !== 'last-delivery') return { ok: false, reason: 'already-started' };
  mission.state = 'carrying';
  return { ok: true, reason: 'started' };
}

export function completeDelivery() {
  if (mission.state !== 'carrying' || mission.id !== 'last-delivery') return { ok: false, reason: 'not-carrying' };
  mission.state = 'complete';
  return { ok: true, reason: 'complete' };
}

// Kick off Mission 2 (the closed road). Called when the courier asks the market
// recipient about the shopkeeper after the delivery completes.
export function askShopkeeper() {
  if (mission.id !== 'last-delivery' || mission.state !== 'complete') return { ok: false, reason: 'not-complete' };
  mission.index = 1;
  mission.id = MISSION_DEFS[1].id;
  mission.state = 'carrying';
  setRoadClosure(true);
  return { ok: true, reason: 'started' };
}

// Meet the shopkeeper -> reveal the documents -> Mission 3 starts.
export function completeShopkeeper() {
  if (mission.id !== 'closed-road' || mission.state !== 'carrying') return { ok: false, reason: 'not-carrying' };
  mission.id = MISSION_DEFS[2].id;
  mission.index = 2;
  mission.state = 'available';
  return { ok: true, reason: 'started' };
}

export function chooseClerk() {
  if (mission.id !== 'last-ferry' || mission.state !== 'available' || mission.done) return { ok: false, reason: 'not-available' };
  mission.state = 'complete';
  mission.done = true;
  mission.epilogue = 'clerk';
  return { ok: true, reason: 'clerk' };
}

export function chooseRepresentative() {
  if (mission.id !== 'last-ferry' || mission.state !== 'available' || mission.done) return { ok: false, reason: 'not-available' };
  mission.state = 'complete';
  mission.done = true;
  mission.epilogue = 'representative';
  return { ok: true, reason: 'representative' };
}

// Replay/restart: full campaign reset (no page reload).
export function resetMissionState() {
  mission.index = 0;
  mission.id = MISSION_DEFS[0].id;
  mission.state = 'available';
  mission.done = false;
  mission.epilogue = null;
  setRoadClosure(false);
}
