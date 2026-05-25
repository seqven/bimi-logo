/**
 * Lutron Homeworks QS TCP client.
 *
 * Connects to the processor via raw TCP (Telnet on port 23).
 * Handles the login handshake, enables monitoring, queues commands
 * with protocol-required rate limiting, and auto-reconnects.
 *
 * Events emitted:
 *   'status'  { status: 'connecting'|'connected'|'disconnected'|'error', detail? }
 *   'update'  <parsed message object from parser.js>
 *   'ready'   (fired once after successful login + monitoring enabled)
 */
import net from 'net';
import { EventEmitter } from 'events';
import { parseLine } from './parser.js';

const RECONNECT_BASE_MS = 5_000;
const RECONNECT_MAX_MS = 60_000;
const KEEPALIVE_INTERVAL_MS = 55_000;
// Minimum gap between commands per protocol spec
const CMD_MIN_DELAY_MS = 100;   // '#' action commands
const QUERY_MIN_DELAY_MS = 1_500; // '?' query commands

export class LutronClient extends EventEmitter {
  constructor() {
    super();
    this.socket = null;
    this.buffer = '';
    this.config = null;
    this.loggedIn = false;
    this.lastStatus = 'disconnected';
    this._reconnectAttempts = 0;
    this._reconnectTimer = null;
    this._keepaliveTimer = null;
    this._queue = [];
    this._draining = false;
    this._lastCmdTime = 0;
  }

  // ── Public API ────────────────────────────────────────────────────────────

  connect(config) {
    this.config = { ...config };
    this._reconnectAttempts = 0;
    this._cleanup(false);
    this._doConnect();
  }

  disconnect() {
    this.config = null;
    this._cleanup(false);
    this._setStatus('disconnected');
  }

  setOutputLevel(id, level, fade = '') {
    const cmd = fade ? `#OUTPUT,${id},1,${level},${fade}` : `#OUTPUT,${id},1,${level}`;
    this._enqueue(cmd, CMD_MIN_DELAY_MS);
  }

  startRaise(id) { this._enqueue(`#OUTPUT,${id},2`, CMD_MIN_DELAY_MS); }
  startLower(id) { this._enqueue(`#OUTPUT,${id},3`, CMD_MIN_DELAY_MS); }
  stopRaiseLower(id) { this._enqueue(`#OUTPUT,${id},4`, CMD_MIN_DELAY_MS); }

  setShadeGroupLevel(id, level, fade = '') {
    const cmd = fade ? `#SHADEGRP,${id},1,${level},${fade}` : `#SHADEGRP,${id},1,${level}`;
    this._enqueue(cmd, CMD_MIN_DELAY_MS);
  }

  setShadeGroupLiftTilt(id, lift, tilt) {
    this._enqueue(`#SHADEGRP,${id},23,${lift},${tilt}`, CMD_MIN_DELAY_MS);
  }

  triggerScene(id, component) {
    this._enqueue(`#DEVICE,${id},${component},3`, CMD_MIN_DELAY_MS);
    // Auto-release after 150 ms
    setTimeout(() => this._enqueue(`#DEVICE,${id},${component},4`, CMD_MIN_DELAY_MS), 150);
  }

  setHVAC(id, action, value) {
    this._enqueue(`#HVAC,${id},${action},${value}`, CMD_MIN_DELAY_MS);
  }

  queryOutput(id) { this._enqueue(`?OUTPUT,${id},1`, QUERY_MIN_DELAY_MS); }
  queryShadeGroup(id) { this._enqueue(`?SHADEGRP,${id},1`, QUERY_MIN_DELAY_MS); }

  // ── Internals ─────────────────────────────────────────────────────────────

  _setStatus(status, detail = null) {
    this.lastStatus = status;
    this.emit('status', { status, detail });
  }

  _doConnect() {
    this._setStatus('connecting');
    const socket = new net.Socket();
    this.socket = socket;
    socket.setEncoding('ascii');
    socket.setTimeout(30_000);

    socket.on('data', data => this._onData(data));
    socket.on('close', () => this._onClose());
    socket.on('error', err => this._setStatus('error', err.message));
    socket.on('timeout', () => socket.destroy());

    socket.connect(this.config.port || 23, this.config.host);
  }

  _onData(data) {
    this.buffer += data;
    // Split on any combination of CR/LF
    const lines = this.buffer.split(/\r\n|\r|\n/);
    this.buffer = lines.pop() ?? '';
    for (const line of lines) this._handleLine(line);
  }

  _handleLine(line) {
    const t = line.trim();
    if (!t) return;
    const lower = t.toLowerCase();

    if (lower === 'login:' || lower.endsWith('login:')) {
      this._rawWrite(this.config.username + '\r\n');
      return;
    }
    if (lower === 'password:' || lower.endsWith('password:')) {
      this._rawWrite(this.config.password + '\r\n');
      return;
    }
    // GNET> prompt = fully logged in
    if (t.includes('GNET>') || t.includes('NET>')) {
      if (!this.loggedIn) {
        this.loggedIn = true;
        this._reconnectAttempts = 0;
        this._onLoggedIn();
      }
      return;
    }

    const parsed = parseLine(t);
    if (parsed) this.emit('update', parsed);
  }

  _onLoggedIn() {
    this._setStatus('connected');
    // Enable all monitoring categories; suppress the interactive GNET> prompt
    this._rawWrite('#MONITORING,255,1\r\n');
    this._rawWrite('#MONITORING,12,2\r\n');
    this.emit('ready');
    // Keepalive: send a benign query every ~55 s so the connection doesn't idle-timeout
    this._keepaliveTimer = setInterval(() => {
      if (this.loggedIn) this._rawWrite('?OUTPUT,1,1\r\n');
    }, KEEPALIVE_INTERVAL_MS);
  }

  _onClose() {
    this._cleanup(true);
    this._setStatus('disconnected');
    if (!this.config) return;

    const delay = Math.min(
      RECONNECT_BASE_MS * Math.pow(1.5, this._reconnectAttempts),
      RECONNECT_MAX_MS,
    );
    this._reconnectAttempts++;
    this._reconnectTimer = setTimeout(() => {
      if (this.config) this._doConnect();
    }, delay);
  }

  _cleanup(keepConfig = true) {
    if (this._reconnectTimer) { clearTimeout(this._reconnectTimer); this._reconnectTimer = null; }
    if (this._keepaliveTimer) { clearInterval(this._keepaliveTimer); this._keepaliveTimer = null; }
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.destroy();
      this.socket = null;
    }
    this.loggedIn = false;
    this.buffer = '';
    this._queue = [];
    this._draining = false;
  }

  _rawWrite(str) {
    try {
      if (this.socket && !this.socket.destroyed) this.socket.write(str, 'ascii');
    } catch { /* ignore */ }
  }

  _enqueue(cmd, minDelay) {
    this._queue.push({ cmd, minDelay });
    this._drain();
  }

  _drain() {
    if (this._draining || !this.loggedIn || this._queue.length === 0) return;
    this._draining = true;
    const next = () => {
      if (this._queue.length === 0 || !this.loggedIn) { this._draining = false; return; }
      const { cmd, minDelay } = this._queue.shift();
      const wait = Math.max(0, this._lastCmdTime + minDelay - Date.now());
      setTimeout(() => {
        this._rawWrite(cmd + '\r\n');
        this._lastCmdTime = Date.now();
        next();
      }, wait);
    };
    next();
  }
}
