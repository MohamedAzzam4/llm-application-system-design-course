import type { FamilyKey, Shape3DId } from './agentic3dLib';
import type { IsoEntity, ResponsibilityColor } from './types';

function colorToFamily(color: ResponsibilityColor): FamilyKey {
  switch (color) {
    case 'purple': return 'intelligence';
    case 'green':  return 'control';
    case 'blue':   return 'truth';
    case 'orange': return 'measurement';
    case 'red':    return 'threats';
    default:       return 'actors';
  }
}

export interface ResolvedShape {
  shapeId: Shape3DId;
  overrideFamily?: FamilyKey;
  scale: number;
  labelYOffset: number;
  pillTopY: number;
  pillBotY: number;
}

const SCALE_BY_SHAPE: Record<Shape3DId, number> = {
  'llm-engine':      0.40,
  'agent-loop':      0.42,
  'planner-dag':     0.38,
  'policy-gate':     0.41,
  'router-switch':   0.40,
  'harness-orch':    0.37,
  'budget-gauge':    0.40,
  'sandbox-cage':    0.38,
  'auth-db':         0.37,
  'hybrid-index':    0.37,
  'context-window':  0.40,
  'durable-queue':   0.40,
  'oracle-verifier': 0.38,
  'telemetry-eval':  0.39,
  'human-approval':  0.39,
  'actors-threats':  0.30,
  'client-device':   0.42,
  'user-crowd':      0.42,
  'poisoned-doc':    0.41,
};

function defaultShapeForColor(color: ResponsibilityColor): Shape3DId {
  switch (color) {
    case 'purple': return 'llm-engine';
    case 'green':  return 'harness-orch';
    case 'blue':   return 'auth-db';
    case 'orange': return 'oracle-verifier';
    case 'red':    return 'poisoned-doc';
    default:       return 'client-device';
  }
}

export function resolveEntityShape(ent: IsoEntity): ResolvedShape {
  const hay = `${ent.id} ${ent.label} ${ent.sublabel ?? ''} ${ent.icon ?? ''}`.toLowerCase();
  const isErrorOrDown = ent.status === 'down' || ent.status === 'error';

  let shapeId: Shape3DId;

  if (ent.shape3d) {
    shapeId = ent.shape3d;
  } else if (
    ent.color === 'red' &&
    /(poison|inject|untrusted|attack|malicious|exfil|leak|evil|trifecta|hijack|adversar|prompt inj)/.test(hay)
  ) {
    shapeId = 'poisoned-doc';
  } else if (ent.kind === 'context-bar') {
    shapeId = 'context-window';
  } else if (ent.kind === 'sandbox') {
    shapeId = 'sandbox-cage';
  } else if (ent.kind === 'queue') {
    shapeId = 'durable-queue';
  } else if (ent.kind === 'human') {
    shapeId = 'human-approval';
  } else if (ent.kind === 'crowd') {
    shapeId = 'user-crowd';
  } else if (ent.kind === 'device') {
    shapeId = 'client-device';
  } else if (ent.kind === 'db') {
    shapeId = /(hybrid|vector|bm25|rrf|rerank|rag index|embed|semantic index)/.test(hay)
      ? 'hybrid-index'
      : 'auth-db';
  } else if (ent.kind === 'verifier') {
    shapeId = /(trace|telemetry|observ|metric|slo|burn|alert|monitor|eval suite|mcnemar|drift|dashboard|span|judge)/.test(hay)
      ? 'telemetry-eval'
      : 'oracle-verifier';
  } else if (ent.kind === 'llm') {
    if (/(react|agent loop|agent core|bounded agent|repair agent|ci agent|coding agent)/.test(hay) || /\bagent\b/.test(hay)) {
      shapeId = 'agent-loop';
    } else if (/(planner|dag|decompos)/.test(hay)) {
      shapeId = 'planner-dag';
    } else if (/(router|route|classify intent|intent extract|triage|cascade)/.test(hay)) {
      shapeId = 'router-switch';
    } else {
      shapeId = 'llm-engine';
    }
  } else if (ent.kind === 'shield') {
    if (/(sandbox|quarantine|container|isolat|microvm|jail)/.test(hay)) {
      shapeId = 'sandbox-cage';
    } else if (/(budget|quota|rate limit|throttl|circuit|breaker|spend|cost guard)/.test(hay)) {
      shapeId = 'budget-gauge';
    } else if (/(router|route|switch|intent|triage)/.test(hay)) {
      shapeId = 'router-switch';
    } else {
      shapeId = 'policy-gate';
    }
  } else if (/(sandbox|quarantine|container|isolat|microvm|jail)/.test(hay)) {
    shapeId = 'sandbox-cage';
  } else if (/(poison|inject|malicious|exfil|trifecta|untrusted doc)/.test(hay)) {
    shapeId = 'poisoned-doc';
  } else if (/(human|hitl|operator|analyst|pr gate|annotat|escalat|reviewer)/.test(hay)) {
    shapeId = 'human-approval';
  } else if (/(react|agent loop|agent core|bounded agent|repair agent|ci agent|coding agent)/.test(hay)) {
    shapeId = 'agent-loop';
  } else if (/(planner|dag|decompos|fan-out|task graph)/.test(hay)) {
    shapeId = 'planner-dag';
  } else if (/(hybrid|vector|bm25|rrf|rerank|rag|retriev|embed|lexical|semantic index)/.test(hay)) {
    shapeId = 'hybrid-index';
  } else if (/(context window|context build|prompt pack|compaction|token budget)/.test(hay)) {
    shapeId = 'context-window';
  } else if (/(queue|backlog|fifo|job queue|dlq|load shed|batcher)/.test(hay)) {
    shapeId = 'durable-queue';
  } else if (/(budget|quota|rate limit|throttl|circuit|breaker|spend|cost guard|reserve)/.test(hay)) {
    shapeId = 'budget-gauge';
  } else if (/(router|route|switch|intent|triage|cascade|dispatch|gateway rout)/.test(hay)) {
    shapeId = 'router-switch';
  } else if (/(trace|telemetry|observ|metric|slo|burn|alert|monitor|eval|judge|span|mcnemar|drift|dashboard)/.test(hay)) {
    shapeId = 'telemetry-eval';
  } else if (/(policy|\bauth\b|\bauthn\b|\bauthz\b|\boauth\b|egress|gate|guard|firewall|allowlist|rbac|redact|dlp|strip|stop guard)/.test(hay)) {
    shapeId = 'policy-gate';
  } else if (/(verif|valid|oracle|test|check|schema|grounding|lint|grader|rubric|assert)/.test(hay)) {
    shapeId = 'oracle-verifier';
  } else if (/(database|\bdb\b|ledger|store|cache|postgres|redis|sql|artifact|history|idemp|audit|memory|registry)/.test(hay)) {
    shapeId = 'auth-db';
  } else if (/(llm|model|inference|decoder|prefill|transformer|gpu|generator|explainer|tokenizer|logits|softmax|reasoning)/.test(hay)) {
    shapeId = 'llm-engine';
  } else if (/(harness|orchestr|control layer|fsm|state machine|coordinator|app service|runtime|workflow|ctrl)/.test(hay)) {
    shapeId = 'harness-orch';
  } else if (/(agent)/.test(hay)) {
    shapeId = 'agent-loop';
  } else {
    shapeId = defaultShapeForColor(ent.color);
  }

  // Respect explicit color family overrides (e.g. down/error turns red/threats)
  let overrideFamily: FamilyKey | undefined;
  if (isErrorOrDown || ent.color === 'red') {
    overrideFamily = 'threats';
  } else {
    const defaultFamForShape: Record<Shape3DId, FamilyKey> = {
      'llm-engine': 'intelligence',
      'agent-loop': 'intelligence',
      'planner-dag': 'intelligence',
      'policy-gate': 'control',
      'router-switch': 'control',
      'harness-orch': 'control',
      'budget-gauge': 'control',
      'sandbox-cage': 'control',
      'auth-db': 'truth',
      'hybrid-index': 'truth',
      'context-window': 'truth',
      'durable-queue': 'truth',
      'oracle-verifier': 'measurement',
      'telemetry-eval': 'measurement',
      'human-approval': 'measurement',
      'actors-threats': 'actors',
      'client-device': 'actors',
      'user-crowd': 'actors',
      'poisoned-doc': 'threats',
    };
    const desired = colorToFamily(ent.color);
    if (desired !== defaultFamForShape[shapeId] && desired !== 'actors') {
      overrideFamily = desired;
    }
  }

  // Vertical anchor offsets in SVG coords so labels & pills clear the 3D silhouettes cleanly
  const tallTop = shapeId === 'llm-engine' || shapeId === 'sandbox-cage' || shapeId === 'oracle-verifier';
  const labelYOffset = shapeId === 'user-crowd' ? 38 : shapeId === 'durable-queue' || shapeId === 'context-window' ? 36 : 40;
  const pillTopY = tallTop ? -90 : shapeId === 'human-approval' || shapeId === 'agent-loop' || shapeId === 'planner-dag' ? -80 : -72;
  const pillBotY = labelYOffset + (ent.sublabel ? 28 : 17);

  return {
    shapeId,
    overrideFamily,
    scale: SCALE_BY_SHAPE[shapeId],
    labelYOffset,
    pillTopY,
    pillBotY,
  };
}
