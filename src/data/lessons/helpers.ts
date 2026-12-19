import type {
  EntityKind,
  HudCardSpec,
  IsoEntity,
  IsoLink,
  IsoZone,
  MetricChip,
  PacketEmitter,
  PacketKind,
  ResponsibilityColor,
  StageScene,
} from '../../engine/types';

export function ent(
  id: string,
  label: string,
  gx: number,
  gy: number,
  color: ResponsibilityColor,
  kind: EntityKind = 'block',
  extra: Partial<IsoEntity> = {}
): IsoEntity {
  return { id, label, gx, gy, color, kind, ...extra };
}

export function link(
  id: string,
  from: string,
  to: string,
  style: IsoLink['style'] = 'solid',
  extra: Partial<IsoLink> = {}
): IsoLink {
  return { id, from, to, style, ...extra };
}

export function pkt(
  linkId: string,
  kind: PacketKind,
  intervalMs = 1500,
  durationMs = 1300,
  extra: Partial<PacketEmitter> = {}
): PacketEmitter {
  return { linkId, kind, intervalMs, durationMs, ...extra };
}

export function chip(
  id: string,
  label: string,
  value: string,
  level: MetricChip['level'] = 'neutral',
  changed = false
): MetricChip {
  return { id, label, value, level, changed };
}

export function scene(
  entities: IsoEntity[],
  links: IsoLink[],
  packets: PacketEmitter[],
  legend: PacketKind[],
  hud?: HudCardSpec[],
  zones?: IsoZone[]
): StageScene {
  return { entities, links, packets, legend, hud, zones };
}
