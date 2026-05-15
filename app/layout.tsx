import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from './providers';
import { SettingsProvider } from './settings-provider';
import { AgentsProvider } from './agents-provider';
import { Sidebar } from '@/components/Sidebar';
import { DynamicFavicon } from '@/components/DynamicFavicon';
import { OnboardingWizard } from '@/components/OnboardingWizard';

export const metadata: Metadata = {
  title: 'A2A Dashboard — Agent Network',
  description: 'A2A Agent Network Management Dashboard',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <SettingsProvider>
            <AgentsProvider>
            <DynamicFavicon />
            <OnboardingWizard />
            <div
              className="flex h-screen overflow-hidden"
              style={{ background: 'var(--bg)' }}
            >
              <Sidebar />

              <main className="flex-1 overflow-hidden relative">
                <div className="md:hidden" style={{ height: '48px', flexShrink: 0 }} />
                {children}
              </main>
            </div>
          </AgentsProvider>
          </SettingsProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
