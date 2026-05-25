/**
 * Lutron Integration Protocol parser.
 * Parses lines beginning with '~' (unsolicited feedback / responses).
 * Returns a structured object or null for unrecognised lines.
 */
export function parseLine(line) {
  line = line.trim();
  if (!line.startsWith('~')) return null;

  const parts = line.slice(1).split(',');
  if (parts.length < 2) return null;

  const type = parts[0].toUpperCase();

  switch (type) {
    case 'OUTPUT': {
      // ~OUTPUT,<id>,<action>,<level>
      return {
        type: 'OUTPUT',
        id: parseInt(parts[1]),
        action: parseInt(parts[2]),
        level: parts[3] != null ? parseFloat(parts[3]) : null,
      };
    }
    case 'DEVICE': {
      // ~DEVICE,<id>,<component>,<action>[,<value>]
      return {
        type: 'DEVICE',
        id: parseInt(parts[1]),
        component: parseInt(parts[2]),
        action: parseInt(parts[3]),
        value: parts[4] != null ? parseFloat(parts[4]) : null,
      };
    }
    case 'SHADEGRP': {
      // ~SHADEGRP,<id>,<action>,<level>
      return {
        type: 'SHADEGRP',
        id: parseInt(parts[1]),
        action: parseInt(parts[2]),
        level: parts[3] != null ? parseFloat(parts[3]) : null,
      };
    }
    case 'HVAC': {
      // ~HVAC,<id>,<action>,<value>[,<value2>]
      return {
        type: 'HVAC',
        id: parseInt(parts[1]),
        action: parseInt(parts[2]),
        values: parts.slice(3),
      };
    }
    case 'MONITORING': {
      return {
        type: 'MONITORING',
        id: parseInt(parts[1]),
        action: parseInt(parts[2]),
        value: parts[3] != null ? parseInt(parts[3]) : null,
      };
    }
    default:
      return null;
  }
}
