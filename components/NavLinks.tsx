'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Map, MessageSquare, Activity, Settings } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useSettings } from '@/app/settings-provider';
import { useAgentsContext } from '@/app/agents-provider';
import { useI18n } from '@/lib/i18n';

function getInitials(name: string | null): string {
  if (!name) return '??'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

interface NavItem {
  href: string;
  labelKey: string;
  icon: LucideIcon;
  badge?: 'agents' | 'health';
}

export function NavLinks({ bottomSlot }: { bottomSlot?: React.ReactNode } = {}) {
  const pathname = usePathname();
  const { settings } = useSettings();
  const { t } = useI18n();
  const agents = useAgentsContext().agents

  const NAV_ITEMS: NavItem[] = [
    { href: '/', labelKey: 'nav.map', icon: Map, badge: 'agents' },
    { href: '/health', labelKey: 'nav.health', icon: Activity, badge: 'health' },
    { href: '/chat', labelKey: 'nav.messages', icon: MessageSquare },
    { href: '/settings', labelKey: 'nav.settings', icon: Settings },
  ];
  const agentCount = agents.length > 0 ? agents.length : null
  const onlineCount = agents.filter(a => a.healthy).length

  function getBadge(item: NavItem): React.ReactNode {
    if (item.badge === 'agents' && agentCount !== null) {
      return (
        <span
          className="nav-badge"
          style={{
            marginLeft: 'auto',
            fontSize: '10px',
            fontFamily: 'var(--font-mono)',
            padding: '1px 6px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--fill-quaternary)',
            color: 'var(--text-tertiary)',
            lineHeight: '16px',
          }}
        >
          {agentCount}
        </span>
      );
    }
    if (item.badge === 'health' && agentCount !== null) {
      const hasOffline = onlineCount < agentCount
      return (
        <span
          style={{
            marginLeft: 'auto',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <span
            className="nav-badge"
            style={{
              fontSize: '10px',
              fontFamily: 'var(--font-mono)',
              padding: '1px 6px',
              borderRadius: 'var(--radius-sm)',
              background: hasOffline ? 'rgba(255,69,58,0.1)' : 'var(--fill-quaternary)',
              color: hasOffline ? 'var(--system-red)' : 'var(--text-tertiary)',
              lineHeight: '16px',
              fontWeight: hasOffline ? 600 : undefined,
            }}
          >
            {onlineCount}/{agentCount}
          </span>
          {hasOffline && (
            <span
              aria-label={t('health.offlineCount', { n: agentCount - onlineCount })}
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: 'var(--system-red)',
                flexShrink: 0,
                animation: 'pulse-red 1.5s ease-in-out infinite',
              }}
            />
          )}
        </span>
      );
    }
    return null;
  }

  return (
    <nav className="flex-1 flex flex-col" style={{ minHeight: 0, overflow: 'hidden' }} aria-label="Main navigation">
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '4px 12px 8px' }}>
        <div
          style={{
            fontSize: '11px',
            fontWeight: 600,
            letterSpacing: '0.06em',
            color: 'var(--text-tertiary)',
            textTransform: 'uppercase',
            padding: '0 8px',
            marginBottom: '2px',
          }}
        >
          {t('nav.network')}
        </div>

        <div className="flex flex-col gap-0.5">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);

            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-item focus-ring ${isActive ? 'nav-item-active' : ''}`}
                aria-label={t(item.labelKey)}
                aria-current={isActive ? 'page' : undefined}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  minHeight: '36px',
                  padding: '0 10px 0 12px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  fontWeight: isActive ? 600 : 500,
                  color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
                  background: isActive ? 'var(--accent-fill)' : 'transparent',
                  textDecoration: 'none',
                  transition: 'all 100ms var(--ease-smooth)',
                }}
              >
                <Icon
                  size={16}
                  style={{
                    flexShrink: 0,
                    color: isActive ? 'var(--accent)' : 'var(--text-tertiary)',
                    transition: 'color 100ms var(--ease-smooth)',
                  }}
                />
                <span style={{ flex: 1 }}>{t(item.labelKey)}</span>
                {getBadge(item)}
              </Link>
            );
          })}
        </div>
      </div>

      <div style={{ flexShrink: 0 }}>
        {bottomSlot}

        <div
          style={{
            borderTop: '1px solid var(--separator)',
            padding: '8px 16px',
          }}
        >
          <div className="flex items-center gap-2.5">
            <div
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '7px',
                background: 'var(--accent-fill)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '11px',
                fontWeight: 700,
                color: 'var(--accent)',
                flexShrink: 0,
                letterSpacing: '-0.02em',
              }}
            >
              {getInitials(settings.operatorName)}
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: '13px',
                  fontWeight: 500,
                  color: 'var(--text-primary)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {settings.operatorName ?? t('nav.operator')}
              </div>
              <div
                style={{
                  fontSize: '11px',
                  color: 'var(--text-tertiary)',
                }}
              >
                {t('nav.owner')}
              </div>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
