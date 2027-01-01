// Minimal structured logger used across services and controllers for debugging.
// Format: [ISO timestamp] [LEVEL] message | key=value pairs
// Levels: info, warn, error. Controlled via LOG_LEVEL env (default: info).

const LEVELS = { info: 0, warn: 1, error: 2 };

const currentLevel = () => {
    const configured = String(process.env.LOG_LEVEL || 'info').toLowerCase();
    return LEVELS[configured] !== undefined ? LEVELS[configured] : LEVELS.info;
};

const format = (level, message, meta) => {
    const parts = [`[${new Date().toISOString()}] [${level.toUpperCase()}] ${message}`];
    if (meta && Object.keys(meta).length > 0) {
        parts.push('| ' + Object.entries(meta)
            .map(([key, value]) => `${key}=${typeof value === 'object' ? JSON.stringify(value) : value}`)
            .join(' '));
    }
    return parts.join(' ');
};

const log = (level, message, meta) => {
    if (LEVELS[level] === undefined || LEVELS[level] < currentLevel()) return;
    const line = format(level, message, meta);
    if (level === 'error') {
        console.error(line);
    } else {
        console.log(line);
    }
};

module.exports = {
    info: (message, meta) => log('info', message, meta),
    warn: (message, meta) => log('warn', message, meta),
    error: (message, meta) => log('error', message, meta)
};