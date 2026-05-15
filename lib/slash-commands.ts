import type { Agent } from './types'

export interface SlashCommand {
  name: string
  description: string
}

type TFunc = (key: string, vars?: Record<string, string | number>) => string

export function getCommands(t: TFunc): SlashCommand[] {
  return [
    { name: '/clear', description: t('slash.clearDesc') },
    { name: '/help', description: t('slash.helpDesc') },
    { name: '/info', description: t('slash.infoDesc') },
    { name: '/tools', description: t('slash.toolsDesc') },
    { name: '/skills', description: t('slash.skillsDesc') },
  ]
}

export interface ParsedCommand {
  command: string
  args: string
}

/** Returns true if input looks like the start of a slash command (leading `/`). */
export function isSlashInput(input: string): boolean {
  return input.trimStart().startsWith('/')
}

/** Parse a complete slash command from input. Returns null if not a valid command. */
export function parseSlashCommand(input: string, t: TFunc): ParsedCommand | null {
  const trimmed = input.trimStart()
  if (!trimmed.startsWith('/')) return null

  const spaceIdx = trimmed.indexOf(' ')
  const command = spaceIdx === -1 ? trimmed.toLowerCase() : trimmed.slice(0, spaceIdx).toLowerCase()
  const args = spaceIdx === -1 ? '' : trimmed.slice(spaceIdx + 1).trim()

  const match = getCommands(t).find(c => c.name === command)
  if (!match) return null

  return { command: match.name, args }
}

/** Return commands matching a partial input (e.g. "/cl" matches "/clear"). */
export function matchCommands(partial: string, t: TFunc): SlashCommand[] {
  const trimmed = partial.trimStart().toLowerCase()
  if (!trimmed.startsWith('/')) return []

  const cmds = getCommands(t)
  if (trimmed === '/') return [...cmds]

  return cmds.filter(c => c.name.startsWith(trimmed))
}

/** Execute a slash command and return the formatted content string for a system message. */
export function executeCommand(command: string, agent: Agent, t: TFunc): { content: string; action?: 'clear' } {
  switch (command) {
    case '/clear':
      return { content: t('slash.cleared'), action: 'clear' }

    case '/help':
      return {
        content: [
          t('slash.helpHeader'),
          '',
          ...getCommands(t).map(c => `\`${c.name}\` -- ${c.description}`),
          '',
          t('slash.helpFooter'),
        ].join('\n'),
      }

    case '/info':
      return {
        content: [
          `**${agent.name}**`,
          agent.title,
          '',
          agent.description,
          '',
          `${agent.healthy ? t('slash.infoOnline') : t('slash.infoOffline')}`,
          t('slash.infoUrl', { url: agent.url }),
          agent.a2aVersion ? t('slash.infoVersion', { version: agent.a2aVersion }) : '',
          t('slash.infoTools', { tools: agent.tools.length > 0 ? agent.tools.join(', ') : t('slash.none') }),
          t('slash.infoSkills', { skills: agent.skills.length > 0 ? agent.skills.join(', ') : t('slash.none') }),
        ].filter(Boolean).join('\n'),
      }

    case '/tools': {
      if (agent.tools.length === 0) {
        return { content: t('slash.noTools', { name: agent.name }) }
      }
      return {
        content: [
          t('slash.toolsHeader', { name: agent.name }),
          '',
          ...agent.tools.map(tool => `- ${tool}`),
        ].join('\n'),
      }
    }

    case '/skills': {
      const skills = agent.skills
      const capabilities = agent.capabilities
      if (skills.length === 0 && Object.keys(capabilities).length === 0) {
        return { content: t('slash.noSkills', { name: agent.name }) }
      }
      const lines: string[] = [t('slash.skillsHeader', { name: agent.name }), '']
      if (skills.length > 0) {
        lines.push(t('slash.skillsSub'), ...skills.map(s => `- ${s}`), '')
      }
      if (Object.keys(capabilities).length > 0) {
        lines.push(t('slash.capabilitiesSub'))
        for (const [key, val] of Object.entries(capabilities)) {
          lines.push(`- ${key}: ${val ? t('slash.yes') : t('slash.no')}`)
        }
      }
      return { content: lines.join('\n') }
    }

    default:
      return { content: t('slash.unknownCommand', { cmd: command }) }
  }
}
