'use strict';

const config = require('../agent_config.json');
const { DEFAULTS, TARGETS, predict } = require('./model.js');

/** Parse a key=value override without modifying the configuration file. */
function parseOverride(arg) {
  const separator = arg.indexOf('=');
  const key = arg.slice(0, separator);
  const raw = arg.slice(separator + 1).trim();
  if (separator < 1 || !raw || !Object.prototype.hasOwnProperty.call(DEFAULTS, key)) {
    throw new Error(`Invalid override: ${arg}. Expected a known key=value pair.`);
  }

  const value = raw === 'true' ? true : raw === 'false' ? false : Number.isFinite(Number(raw))
    ? Number(raw) : raw;
  if (typeof value !== typeof DEFAULTS[key]) {
    throw new TypeError(`Invalid value for ${key}: expected ${typeof DEFAULTS[key]}.`);
  }
  return [key, value];
}

/** Format a KPI for display only. */
function formatValue(key, value) {
  if (key === 'cost') return `$${value.toFixed(3)}`;
  if (key === 'lat') return `${value.toFixed(1)} s`;
  if (key === 'iters') return Number.isInteger(value) ? String(value) : value.toFixed(2);
  return `${(value * 100).toFixed(1)}%`;
}

/** Compare the unrounded result with its target. */
function passes(value, { operator, value: target }) {
  if (operator === '>=') return value >= target;
  if (operator === '<=') return value <= target;
  return value === target;
}

const overrides = Object.fromEntries(process.argv.slice(2).map(parseOverride));
const values = predict({ ...config, ...overrides });
console.table(Object.entries(TARGETS).map(([key, target]) => ({
  KPI: target.name,
  Predicted: formatValue(key, values[key]),
  Target: `${target.operator} ${formatValue(key, target.value)}`,
  Result: passes(values[key], target) ? 'PASS' : 'FAIL',
})));
