// The sockets of the switchboard (spec 0023.4, AC-A8), in the order they
// stand on their side.

export const channelNames = ["site", "whatsapp", "instagram", "staff"] as const;
export type ChannelName = (typeof channelNames)[number];

export const systemNames = ["files", "orders", "dates", "people"] as const;
export type SystemName = (typeof systemNames)[number];

/** One cord joins a channel to a system. */
export interface Join {
  channel: ChannelName;
  system: SystemName;
}

export const firstJoin: Join = { channel: "whatsapp", system: "orders" };

export const isChannel = (name: string): name is ChannelName =>
  channelNames.some((channel) => channel === name);
export const isSystem = (name: string): name is SystemName =>
  systemNames.some((system) => system === name);
