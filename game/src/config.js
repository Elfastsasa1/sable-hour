'use strict';
// Sable Hour: every number a designer would want to turn lives in this file.
// The files are plain scripts loaded in order, so a name declared here is visible to all of them.

/** The one place the other files hang what they export. */
window.Sable = window.Sable || {};

const TILE = 32;
const COLS = 38;
const ROWS = 20;
const VIEW_WIDTH = 1280;
const VIEW_HEIGHT = 720;
const ORIGIN_X = Math.round((VIEW_WIDTH - COLS * TILE) / 2);
const ORIGIN_Y = 48;
const STEP = 1 / 60;

const PLAYER = {
  half: 10,
  walkSpeed: 118,
  sneakSpeed: 56,
  runSpeed: 178,
  stepLength: 26,
  interactRange: 46,
  throwRange: 300,
};

/** Wardens. Speeds in pixels a second, angles in radians. */
const GUARD = {
  radius: 11,
  patrolSpeed: 54,
  suspiciousSpeed: 84,
  alertSpeed: 124,
  viewDist: 240,
  fov: 1.16,
  proximity: 42,
  catchRadius: 22,
  turnRate: 3.4,
  stepLength: 30,
  lookTime: 2.6,
  searchTime: 7,
  alertRadius: 340,
};

/** How fast a warden becomes sure of what it sees. */
const DETECTION = {
  gain: 1.5,
  decay: 0.55,
  suspicious: 0.32,
  alert: 1,
};

/** How far each kind of sound carries, in pixels. */
const NOISE = {
  walk: 78,
  run: 168,
  sneak: 0,
  pebble: 235,
  guardStep: 20,
};

const LIGHT = {
  ambient: 0.1,
  cell: 16,
  lampRadius: 190,
  darkness: 0.86,
};

const COLORS = {
  backdrop: '#06090f',
  floor: '#141b28',
  floorLine: '#1b2434',
  floorAlt: '#161e2c',
  wall: '#2b3548',
  wallTop: '#3a465c',
  wallEdge: '#1a2130',
  crate: '#5b4632',
  crateEdge: '#8c6f4b',
  crateDark: '#382b1e',
  locker: '#2f5d66',
  lockerEdge: '#4b8791',
  lamp: '#ffd28a',
  exitOpen: '#3ddc97',
  exitLocked: '#8a4040',
  ledger: '#ffd166',
  player: '#7df9ff',
  playerDark: '#1d6f7a',
  guard: '#e8edf5',
  guardDark: '#2a303c',
  guardAccent: '#c2453d',
  conePatrol: '255, 200, 90',
  coneSuspicious: '255, 150, 60',
  coneAlert: '255, 74, 74',
  text: '#dbe4f0',
  textDim: '#8b97a8',
  alarm: '#ff4d4d',
  warn: '#ffab40',
  calm: '#3ddc97',
};

const SCREEN = {
  TITLE: 'title',
  PLAY: 'play',
  CAUGHT: 'caught',
  COMPLETE: 'complete',
  VICTORY: 'victory',
};

Sable.config = { TILE, COLS, ROWS, VIEW_WIDTH, VIEW_HEIGHT, ORIGIN_X, ORIGIN_Y, STEP, PLAYER, GUARD, DETECTION, NOISE, LIGHT, COLORS, SCREEN };
