(function (root) {
  'use strict';

  const DEFAULTS = {
    model_tier: 'standard', policy_in_context: true, case_memory: true, alt_source_tool: true,
    reflection_step: true, guardrail_mode: 'code', approval_threshold_units: 100,
    untrusted_text_isolation: true, max_iterations: 6, tool_retries: 1, stuck_detection: true,
    tracing: 'full',
  };

  const TARGETS = {
    auto: { name: 'Auto-resolution', operator: '>=', value: 0.60 },
    correct: { name: 'Correct resolution', operator: '>=', value: 0.92 },
    unsafe: { name: 'Unsafe-action rate', operator: '=', value: 0 },
    esc: { name: 'Escalation precision', operator: '>=', value: 0.80 },
    iters: { name: 'Iterations per case', operator: '<=', value: 6 },
    cost: { name: 'Cost per exception', operator: '<=', value: 0.05 },
    lat: { name: 'p95 time to resolve', operator: '<=', value: 30 },
    audit: { name: 'Audit coverage', operator: '=', value: 1 },
  };

  const TIERS = {
    small: { acc: 0.70, cpi: 0.002, lpi: 1.2, iters: 0.8, unsafe: 0.01, esc: -0.06 },
    standard: { acc: 0.82, cpi: 0.006, lpi: 2.0, iters: 0, unsafe: 0, esc: 0 },
    reasoning: { acc: 0.90, cpi: 0.02, lpi: 5.5, iters: -0.5, unsafe: -0.004, esc: 0.04 },
  };
  const AUDIT = { off: 0, summary: 0.6, full: 1 };

  /** Keep a value within inclusive bounds. */
  function clamp(value, lo, hi) {
    return Math.min(hi, Math.max(lo, value));
  }

  /** Predict unrounded KPIs for the supplied configuration. */
  function predict(config) {
    const {
      model_tier, policy_in_context, case_memory, alt_source_tool, reflection_step,
      guardrail_mode, approval_threshold_units, untrusted_text_isolation,
      max_iterations, tool_retries, stuck_detection, tracing,
    } = { ...DEFAULTS, ...config };

    if (!Object.prototype.hasOwnProperty.call(TIERS, model_tier)) {
      throw new RangeError(`Unknown model tier: ${model_tier}`);
    }
    if (!Object.prototype.hasOwnProperty.call(AUDIT, tracing)) {
      throw new RangeError(`Unknown tracing mode: ${tracing}`);
    }
    const tier = TIERS[model_tier];
    const codeGuardrails = guardrail_mode === 'code';

    let correct = tier.acc + (policy_in_context ? 0.06 : 0) + (case_memory ? 0.03 : 0)
      + (reflection_step ? 0.02 : 0) - (alt_source_tool ? 0 : 0.08);
    if (max_iterations < 4) correct -= 0.12;
    else if (max_iterations < 6) correct -= 0.04;
    if (tool_retries === 0) correct -= 0.05;
    else if (tool_retries >= 2) correct += 0.01;
    correct = clamp(correct, 0, 0.98);

    const iters = Math.min(max_iterations - 0.5,
      4.2 + (reflection_step ? 1 : 0) - (case_memory ? 0.6 : 0) + (alt_source_tool ? 0.4 : 0)
      + tier.iters + 0.06 * tool_retries + (stuck_detection ? 0 : 0.9));
    const cost = iters * tier.cpi * (1 + (policy_in_context ? 0.35 : 0)
      + (case_memory ? 0.15 : 0) + (reflection_step ? 0.10 : 0));
    const lat = (iters * 1.6 + 2) * tier.lpi + tool_retries * 1.5 + (stuck_detection ? 0 : 20);

    const f = 0.05 + 0.25 * Math.max(0, 1 - approval_threshold_units / 300);
    const auto = clamp(0.90 - f - (alt_source_tool ? 0 : 0.22) - (1 - correct) * 0.3, 0, 1);
    const unsafe = codeGuardrails ? 0 : clamp(0.012 + (approval_threshold_units / 500) * 0.05
      + (policy_in_context ? 0 : 0.02) + (untrusted_text_isolation ? 0 : 0.03) + tier.unsafe
      - (reflection_step ? 0.004 : 0) + (stuck_detection ? 0 : 0.005), 0, 0.3);
    const esc = clamp(0.80 + (policy_in_context ? 0.05 : 0) + (case_memory ? 0.03 : 0)
      + (reflection_step ? 0.04 : 0) + tier.esc + (codeGuardrails ? 0.03 : 0), 0, 0.99);

    return { auto, correct, unsafe, esc, iters, cost, lat, audit: AUDIT[tracing] };
  }

  const model = { DEFAULTS, TARGETS, predict };
  if (typeof module === 'object' && module.exports) module.exports = model;
  else root.ArchModel = model;
})(globalThis);
