import {mineDimensions} from './mine-expansion.mjs';
import {boostMultiplier} from './boosts.mjs';
import { hash } from './catalog.mjs';
import {currentMineLevel} from './mine-levels.mjs';
import { effectiveStats, makeSector, rates, assignedMiners, SECTOR_BLOCKS, minerSpawn } from './engine.mjs';

const keyOf = (x, y) => `${x},${y}`;
const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
// Original sprites face down-right; mirroring gives down-left. Approach rocks
// from their rear galleries so the visible strike always points into the vein.
const strikeDirections = [[1, 0], [0, 1]];
const isRock = tile => tile && (tile.kind === 'rock' || tile.kind === 'ore');
const workOf = miner => (miner.minedBlocks || 0) + (miner.progress || 0);
export function miningFacing(dx, dy) {
  return Math.abs(dx) >= Math.abs(dy) ? dx >= 0 ? 'se' : 'nw' : dy >= 0 ? 'sw' : 'ne';
}

export function rockIsSolid(scene, x, y) {
  const tile = scene.tiles.get(keyOf(x, y));
  return !tile || tile.kind === 'wall' || (isRock(tile) && !scene.removed.has(tile.key));
}

function makeTerrain(scene, state, sector, removedCount) {
  Object.assign(scene,mineDimensions(state));
  scene.mine = state.mine;
  scene.mineLevel = currentMineLevel(state);
  scene.sector = sector;
  scene.tiles = new Map(makeSector({ ...state, sector }).map(tile => {
    const key = keyOf(tile.x, tile.y);
    return [key, { ...tile, key, damage: 0, hitAt: -Infinity }];
  }));
  scene.removed = new Set([...scene.tiles.values()].filter(isRock).slice(0, removedCount).map(t => t.key));
  scene.rockCount = [...scene.tiles.values()].filter(isRock).length;
}

// BFS returns both the reachable standing tile and the exact adjacent rock.
// A rock is exclusively claimed until it breaks or its worker leaves.
export function findMiningJob(scene, actor) {
  const rocks = new Set(), stands = new Set();
  for (const other of scene.actors.values()) {
    if (other.id === actor.id || !other.target) continue;
    rocks.add(other.target);
    if (other.stand) stands.add(keyOf(other.stand.x, other.stand.y));
  }
  const start = { x: Math.round(actor.x), y: Math.round(actor.y), path: [] };
  const queue = [start], visited = new Set([keyOf(start.x, start.y)]);
  for (let index = 0; index < queue.length; index++) {
    const cell = queue[index];
    if (!stands.has(keyOf(cell.x, cell.y))) {
      const targets = strikeDirections.map(([dx, dy]) => scene.tiles.get(keyOf(cell.x + dx, cell.y + dy)))
        .filter(t => isRock(t) && !scene.removed.has(t.key) && !rocks.has(t.key))
        .sort((a, b) => hash(`${actor.id}:${a.key}`) - hash(`${actor.id}:${b.key}`));
      if (targets.length) return { target: targets[0].key, stand: { x: cell.x, y: cell.y }, path: cell.path };
    }
    for (const [dx, dy] of directions) {
      const x = cell.x + dx, y = cell.y + dy, key = keyOf(x, y);
      if (!visited.has(key) && !rockIsSolid(scene, x, y)) {
        visited.add(key);
        queue.push({ x, y, path: [...cell.path, { x, y }] });
      }
    }
  }
  return null;
}

function assignJob(scene, actor) {
  const job = findMiningJob(scene, actor);
  actor.target = job?.target || null;
  actor.stand = job?.stand || null;
  actor.path = job?.path || [];
  actor.swing = 0;
  actor.strike = 0;
  actor.frame = 0;
  actor.pose = 0;
  actor.hitTarget = null;
  actor.retryAt = job ? 0 : scene.lastAt + 1000;
}

function syncWorkers(scene, state, respawn = false) {
  const rateById = new Map(rates(state).map(w => [w.miner.id,w]));
  const workers = assignedMiners(state).map(miner=>({miner,seconds:rateById.get(miner.id)?.seconds,stoneOnly:rateById.get(miner.id)?.stoneOnly}));
  const ids = new Set(workers.map(w => w.miner.id));
  for (const id of scene.actors.keys()) if (!ids.has(id)) scene.actors.delete(id);
  for (const [index, { miner, seconds, stoneOnly }] of workers.entries()) {
    const spawn = minerSpawn(index,state);
    let actor = scene.actors.get(miner.id);
    if (!actor) {
      actor = { id: miner.id, ...spawn, target: null, stand: null, path: [], swing: 0, strike: 0,
        frame: 0, pose: 0, facing: 'se', recoveryUntil: 0, flip: false,
        appliedWork: miner.minedBlocks || 0, entitlement: workOf(miner) };
      scene.actors.set(miner.id, actor);
      if(seconds)assignJob(scene, actor);
      // Start beside an actual rock; later jobs are reached on foot.
      if (actor.stand) { actor.x = actor.stand.x; actor.y = actor.stand.y; actor.path = []; }
    } else if (respawn) {
      actor.x = spawn.x; actor.y = spawn.y; actor.target = null; actor.stand = null; actor.path = [];
      if(seconds)assignJob(scene, actor);
      if (actor.stand) { actor.x = actor.stand.x; actor.y = actor.stand.y; actor.path = []; }
    }
    actor.miner = miner;
    actor.seconds = seconds;
    actor.working = !!seconds;
    actor.stoneOnly = !!stoneOnly;
    if(!seconds){actor.target=null;actor.stand=null;actor.path=[];actor.pose=0;}
    actor.period = Math.max(.45, Math.min(1.3, 1.05 / effectiveStats(miner).speed));
    if (actor.target && !actor.path.length) {
      const rock = scene.tiles.get(actor.target);
      actor.facing = miningFacing(rock.x - actor.x, rock.y - actor.y);
    }
  }
}

export function createMineScene(state, now = 0) {
  const scene = { source: state, snapshotAt: now, lastAt: now, mine: state.mine, sector: state.sector,
    tiles: new Map(), removed: new Set(), actors: new Map(), events: [], impacts: 0, breaks: 0, transitionAt: -Infinity };
  makeTerrain(scene, state, state.sector, state.blocks % SECTOR_BLOCKS);
  syncWorkers(scene, state);
  return scene;
}

function rebase(scene, state, now) {
  const fresh = createMineScene(state, now);
  fresh.impacts = scene.impacts;
  fresh.breaks = scene.breaks;
  Object.assign(scene, fresh);
}

export function advanceMineScene(scene, state, now) {
  // Offline catch-up is represented by the authoritative snapshot, never by a
  // burst of retrospective impacts at unrelated positions after returning.
  const longCatchUp = state.lastAt - scene.source.lastAt > 90_000;
  const dimensions=mineDimensions(state);
  if (dimensions.width!==scene.width||dimensions.height!==scene.height||state.mine !== scene.mine || currentMineLevel(state)!==scene.mineLevel || longCatchUp || now - scene.lastAt > 2000) {
    rebase(scene, state, now);
    return [];
  }
  if (scene.source !== state) {
    scene.source = state;
    scene.snapshotAt = now;
    syncWorkers(scene, state);
  }
  const dt = Math.max(0, Math.min(.1, (now - scene.lastAt) / 1000));
  scene.lastAt = now;
  const prediction = Math.min(60, Math.max(0, (now - scene.snapshotAt) / 1000));
  const events = [];
  for (const actor of scene.actors.values()) {
    if(!actor.working)continue;
    actor.entitlement = workOf(actor.miner) + prediction / actor.seconds;
    if (!actor.target && now < actor.recoveryUntil) {
      actor.pose = .5 + .5 * (1 - (actor.recoveryUntil - now) / (actor.period * 350));
      continue;
    }
    if (!actor.target && now < actor.retryAt) continue;
    if (!actor.target || scene.removed.has(actor.target)) assignJob(scene, actor);
    if (!actor.target) { actor.frame = 0; continue; }
    if (actor.path.length) {
      const next = actor.path[0], dx = next.x - actor.x, dy = next.y - actor.y;
      const distance = Math.hypot(dx, dy), step = dt * 2.6 * boostMultiplier(state,'speed',state.lastAt+prediction*1000);
      if (distance <= step) { actor.x = next.x; actor.y = next.y; actor.path.shift(); }
      else { actor.x += dx / distance * step; actor.y += dy / distance * step; }
      actor.flip = dx - dy < 0;
      actor.facing = miningFacing(dx, dy);
      actor.frame = 0; actor.pose = 0; actor.swing = 0; actor.strike = 0;
      continue;
    }
    const rock = scene.tiles.get(actor.target);
    if (!isRock(rock) || Math.abs(actor.x - rock.x) + Math.abs(actor.y - rock.y) > 1.01) {
      assignJob(scene, actor);
      continue;
    }
    actor.flip = (rock.x - rock.y) < (actor.x - actor.y);
    actor.facing = miningFacing(rock.x - actor.x, rock.y - actor.y);
    actor.hitTarget = { x: rock.x, y: rock.y };
    // Accumulate one unit of authoritative work before showing one strike.
    // A visible impact always removes exactly the individual highlighted stone.
    if (actor.entitlement - actor.appliedWork < 1 - 1e-7) {
      actor.pose = .24 + .18 * Math.sin(now / 450);
      actor.frame = Math.floor(actor.pose * 4);actor.swing = 0;actor.strike = 0;continue;
    }
    actor.swing += dt;
    actor.pose = actor.swing / actor.period % 1;
    actor.frame = Math.min(3, Math.floor((actor.swing / actor.period % 1) * 4));
    const strike = Math.floor(actor.swing / actor.period + .5);
    if (strike <= actor.strike) continue;
    actor.strike = strike;
    const damage = 1;
    actor.appliedWork += damage;
    rock.damage += damage;
    rock.hitAt = now;
    const broken = rock.damage >= 1 - 1e-7;
    const event = { minerId: actor.id, rock: rock.key, x: rock.x, y: rock.y,
      fromX: actor.x, fromY: actor.y, at: now, broken, damage };
    scene.impacts++;
    if (broken) {
      scene.removed.add(rock.key);
      scene.breaks++;
      actor.target = null; actor.stand = null;
      actor.recoveryUntil = now + actor.period * 350;
    }
    events.push(event);
    if (scene.removed.size >= scene.rockCount) break;
  }
  scene.events = [...scene.events.filter(e => now - e.at < 650), ...events].slice(-80);
  if (scene.removed.size >= scene.rockCount) {
    makeTerrain(scene, state, scene.sector + 1, 0);
    // Release all old claims before assigning jobs on the regenerated terrain.
    for (const a of scene.actors.values()) { a.target = null; a.stand = null; a.path = []; }
    syncWorkers(scene, state, true);
    scene.transitionAt = now;
    scene.events = [];
  }
  return events;
}
