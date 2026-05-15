/** Emoji mapping for known A2A agents. Fallback: robot face. */
export const AGENT_EMOJI_MAP: Record<string, string> = {
  '若兰': '\u{1F338}',   // 🌸
  '阿轩': '⚡',       // ⚡
  'Jeason': '\u{1F4BC}', // 💼
  'Kai': '\u{1F525}',    // 🔥
  '小虾': '\u{1F990}',   // 🦐
  '墨丘': '✒️', // ✒️
  '苏念': '\u{1F319}',   // 🌙
  '清漪': '\u{1F4A7}',   // 💧
}

export const DEFAULT_AGENT_EMOJI = '\u{1F916}' // 🤖

export function getAgentEmoji(name: string): string {
  return AGENT_EMOJI_MAP[name] || DEFAULT_AGENT_EMOJI
}

/** 15-color rotating palette for agent nodes. */
export const AGENT_COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
  '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F',
  '#BB8FCE', '#85C1E9', '#F8C471', '#82E0AA',
  '#F1948A', '#AED6F1', '#D7BDE2',
]

export function getAgentColor(index: number): string {
  return AGENT_COLORS[index % AGENT_COLORS.length]
}
