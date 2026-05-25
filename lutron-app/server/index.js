/**
 * Lutron Homeworks QS Manager — Node.js backend
 *
 * - Express HTTP server (serves React build in production)
 * - WebSocket server bridging browser clients to the Lutron TCP connection
 * - Persists connection config and device/room layout to server/data/
 */
import express from 'express';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import xml2js from 'xml2js';
import { LutronClient } from './lutron.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, 'data');
const CONN_FILE = join(DATA_DIR, 'connection.json');
const DEVICES_FILE = join(DATA_DIR, 'devices.json');

if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });

// ── Persistence helpers ───────────────────────────────────────────────────

function loadJSON(path, fallback) {
  try { return JSON.parse(readFileSync(path, 'utf8')); } catch { return fallback; }
}
function saveJSON(path, data) {
  writeFileSync(path, JSON.stringify(data, null, 2), 'utf8');
}

// ── State ─────────────────────────────────────────────────────────────────

let connConfig = loadJSON(CONN_FILE, { host: '', port: 23, username: 'lutron', password: 'integration' });
let deviceConfig = loadJSON(DEVICES_FILE, { rooms: {}, devices: {} });
// Live level cache: id -> { level?, tilt?, hvac? }
const liveState = {};

// ── Express + WebSocket setup ─────────────────────────────────────────────

const app = express();
app.use(express.json({ limit: '10mb' }));

const clientDist = join(__dirname, '../client/dist');
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => res.sendFile(join(clientDist, 'index.html')));
}

const httpServer = createServer(app);
const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

// ── Lutron client ─────────────────────────────────────────────────────────

const lutron = new LutronClient();

function broadcast(msg) {
  const json = JSON.stringify(msg);
  for (const ws of wss.clients) {
    if (ws.readyState === 1 /* OPEN */) ws.send(json);
  }
}

lutron.on('status', ({ status, detail }) => {
  broadcast({ type: 'STATUS', status, detail });
});

lutron.on('ready', () => {
  // Query current levels for all configured devices
  for (const [rawId, dev] of Object.entries(deviceConfig.devices)) {
    const id = parseInt(rawId);
    if (dev.deviceType === 'DIMMER' || dev.deviceType === 'SWITCH') {
      lutron.queryOutput(id);
    } else if (dev.deviceType === 'SHADEGRP' || dev.deviceType === 'SHADE') {
      lutron.queryShadeGroup(id);
    }
  }
});

lutron.on('update', (msg) => {
  // Cache live state
  if (msg.type === 'OUTPUT' && msg.action === 1 && msg.level != null) {
    liveState[msg.id] = { ...liveState[msg.id], level: msg.level };
  } else if (msg.type === 'SHADEGRP' && msg.action === 1 && msg.level != null) {
    liveState[msg.id] = { ...liveState[msg.id], level: msg.level };
  } else if (msg.type === 'HVAC') {
    const hvac = liveState[msg.id]?.hvac ?? {};
    // action 1=heatSP, 2=coolSP, 3=mode, 4=fan, 14=currentTemp
    const actionMap = { 1: 'heatSetpoint', 2: 'coolSetpoint', 3: 'mode', 4: 'fan', 14: 'currentTemp' };
    const key = actionMap[msg.action];
    if (key) hvac[key] = msg.values[0];
    liveState[msg.id] = { ...liveState[msg.id], hvac };
  }
  broadcast({ type: 'UPDATE', ...msg });
});

// Auto-connect on startup if host is configured
if (connConfig.host) {
  setTimeout(() => lutron.connect(connConfig), 500);
}

// ── WebSocket message handler ─────────────────────────────────────────────

wss.on('connection', (ws) => {
  // Send current state to newly connected browser
  ws.send(JSON.stringify({ type: 'STATUS', status: lutron.lastStatus }));
  ws.send(JSON.stringify({ type: 'CONFIG', ...deviceConfig, connection: connConfig }));
  ws.send(JSON.stringify({ type: 'STATE', state: liveState }));

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }

    switch (msg.type) {
      // ── Connection management ─────────────────────────────────────────
      case 'CONNECT': {
        connConfig = { host: msg.host, port: msg.port || 23, username: msg.username, password: msg.password };
        saveJSON(CONN_FILE, connConfig);
        lutron.connect(connConfig);
        break;
      }
      case 'DISCONNECT':
        lutron.disconnect();
        break;

      // ── Output (dimmer / switch) ───────────────────────────────────────
      case 'SET_LEVEL':
        lutron.setOutputLevel(msg.id, msg.level, msg.fade || '');
        break;
      case 'START_RAISE':
        lutron.startRaise(msg.id);
        break;
      case 'START_LOWER':
        lutron.startLower(msg.id);
        break;
      case 'STOP_RAISE_LOWER':
        lutron.stopRaiseLower(msg.id);
        break;

      // ── Shade groups ──────────────────────────────────────────────────
      case 'SET_SHADE':
        lutron.setShadeGroupLevel(msg.id, msg.level, msg.fade || '');
        break;
      case 'SET_SHADE_LIFT_TILT':
        lutron.setShadeGroupLiftTilt(msg.id, msg.lift, msg.tilt);
        break;

      // ── Scenes (phantom keypads) ──────────────────────────────────────
      case 'TRIGGER_SCENE':
        lutron.triggerScene(msg.id, msg.component);
        break;

      // ── HVAC ──────────────────────────────────────────────────────────
      case 'SET_HVAC':
        lutron.setHVAC(msg.id, msg.action, msg.value);
        break;

      // ── Room-level commands ────────────────────────────────────────────
      case 'ALL_OFF': {
        for (const [rawId, dev] of Object.entries(deviceConfig.devices)) {
          if (dev.roomId !== msg.roomId) continue;
          const id = parseInt(rawId);
          if (dev.deviceType === 'DIMMER' || dev.deviceType === 'SWITCH') {
            lutron.setOutputLevel(id, 0, msg.fade || '00:02');
          }
        }
        break;
      }
      case 'ALL_ON': {
        for (const [rawId, dev] of Object.entries(deviceConfig.devices)) {
          if (dev.roomId !== msg.roomId) continue;
          const id = parseInt(rawId);
          if (dev.deviceType === 'DIMMER' || dev.deviceType === 'SWITCH') {
            lutron.setOutputLevel(id, 100, msg.fade || '00:02');
          }
        }
        break;
      }

      // ── Config management ─────────────────────────────────────────────
      case 'GET_CONFIG':
        ws.send(JSON.stringify({ type: 'CONFIG', ...deviceConfig, connection: connConfig }));
        break;

      case 'SAVE_CONFIG':
        deviceConfig = { rooms: msg.rooms, devices: msg.devices };
        saveJSON(DEVICES_FILE, deviceConfig);
        broadcast({ type: 'CONFIG', ...deviceConfig });
        break;

      case 'SAVE_CONNECTION':
        connConfig = { host: msg.host, port: msg.port || 23, username: msg.username, password: msg.password };
        saveJSON(CONN_FILE, connConfig);
        ws.send(JSON.stringify({ type: 'CONNECTION_SAVED' }));
        break;

      case 'IMPORT_XML': {
        try {
          const parsed = parseHWQSXml(msg.xml);
          deviceConfig = parsed;
          saveJSON(DEVICES_FILE, deviceConfig);
          broadcast({ type: 'CONFIG', ...deviceConfig });
          ws.send(JSON.stringify({ type: 'IMPORT_SUCCESS', count: Object.keys(parsed.devices).length }));
        } catch (e) {
          ws.send(JSON.stringify({ type: 'ERROR', message: `XML parse failed: ${e.message}` }));
        }
        break;
      }
    }
  });
});

// ── HWQS XML import ───────────────────────────────────────────────────────

function parseHWQSXml(xmlString) {
  let result;
  xml2js.parseString(xmlString, { explicitArray: false }, (err, r) => {
    if (err) throw err;
    result = r;
  });
  if (!result) throw new Error('Empty parse result');

  const rooms = {};
  const devices = {};
  let roomCounter = 1;

  function processArea(area) {
    const areas = Array.isArray(area) ? area : [area];
    for (const a of areas) {
      if (!a || !a.$) continue;
      const roomName = a.$.Name || a.$.name || `Area ${roomCounter}`;
      const roomId = `room_${roomCounter++}`;
      rooms[roomId] = { id: roomId, name: roomName };

      // Outputs (dimmers, switches, CCOs, individual shades)
      const outputs = toArray(a.Output || a.output);
      for (const out of outputs) {
        const attr = out.$ || {};
        const id = attr.IntegrationID || attr.integrationId;
        if (!id) continue;
        devices[id] = {
          id: parseInt(id),
          name: attr.Name || attr.name || `Output ${id}`,
          deviceType: mapOutputType(attr.OutputType || attr.outputType || ''),
          roomId,
          roomName,
        };
      }

      // Shade groups
      const shadeGroups = toArray(a.ShadeGroup || a.shadeGroup);
      for (const sg of shadeGroups) {
        const attr = sg.$ || {};
        const id = attr.IntegrationID || attr.integrationId;
        if (!id) continue;
        devices[id] = {
          id: parseInt(id),
          name: attr.Name || attr.name || `Shade Group ${id}`,
          deviceType: 'SHADEGRP',
          roomId,
          roomName,
          hasTilt: (attr.Type || '').toLowerCase().includes('venetian'),
        };
      }

      // Devices (keypads, HVAC, sensors)
      const devs = toArray(a.Device || a.device);
      for (const d of devs) {
        const attr = d.$ || {};
        const id = attr.IntegrationID || attr.integrationId;
        if (!id) continue;
        const dtype = (attr.DeviceType || attr.deviceType || '').toUpperCase();
        if (dtype.includes('HVAC') || dtype.includes('THERMOSTAT')) {
          devices[id] = {
            id: parseInt(id),
            name: attr.Name || attr.name || `HVAC ${id}`,
            deviceType: 'HVAC',
            roomId,
            roomName,
          };
        } else if (dtype.includes('KEYPAD') || dtype.includes('PHANTOM')) {
          const components = toArray(d.Button || d.button);
          for (const btn of components) {
            const battr = btn.$ || {};
            const comp = battr.Number || battr.number;
            const bname = battr.Name || battr.name;
            if (!comp || !bname) continue;
            const sceneId = `${id}_${comp}`;
            devices[sceneId] = {
              id: parseInt(id),
              component: parseInt(comp),
              name: bname,
              deviceType: 'SCENE',
              roomId,
              roomName,
            };
          }
        }
      }

      // Recurse sub-areas
      if (a.Area) processArea(a.Area);
    }
  }

  const root = result?.Project || result?.project || result;
  if (root?.Area) processArea(root.Area);
  else if (root?.DbExportInfo?.Project?.Area) processArea(root.DbExportInfo.Project.Area);

  return { rooms, devices };
}

function mapOutputType(type) {
  const t = type.toUpperCase();
  if (t.includes('SHADE') || t.includes('MOTOR')) return 'SHADEGRP';
  if (t.includes('NON_DIM') || t.includes('NONDIM') || t.includes('SWITCH') || t.includes('RELAY')) return 'SWITCH';
  if (t.includes('CCO') || t.includes('CONTACT_CLOSURE')) return 'CCO';
  return 'DIMMER';
}

function toArray(v) {
  if (!v) return [];
  return Array.isArray(v) ? v : [v];
}

// ── Start server ──────────────────────────────────────────────────────────

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`Lutron Homeworks QS Manager → http://localhost:${PORT}`);
  if (!connConfig.host) console.log('  No Lutron host configured — open Settings to connect.');
});
