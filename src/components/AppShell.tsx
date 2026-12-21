'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Building2,
  Users,
  Briefcase,
  Award,
  Target,
  FolderOpen,
  UserPlus,
  Grid3X3,
  TrendingUp,
  GraduationCap,
  ClipboardList,
  FileStack,
  BarChart3,
  Sparkles,
  Share2,
  Settings,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import type { SessionPayload } from '@/lib/auth';

const MENU_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/companies', label: 'Aziende', icon: Building2 },
  { href: '/people', label: 'Persone', icon: Users },
  { href: '/roles', label: 'Ruoli professionali', icon: Briefcase },
  { href: '/competencies', label: 'Libreria competenze', icon: Award },
  { href: '/activities', label: 'Libreria attività e obiettivi', icon: Target },
  { href: '/resources', label: 'Risorse e procedure', icon: FolderOpen },
  { href: '/onboarding', label: 'Onboarding', icon: UserPlus },
  { href: '/skill-matrix', label: 'Skill Matrix', icon: Grid3X3 },
  { href: '/development-plans', label: 'Piani di sviluppo individuali', icon: TrendingUp },
  { href: '/training-needs', label: 'Fabbisogni formativi', icon: GraduationCap },
  { href: '/surveys', label: 'Survey e questionari', icon: ClipboardList },
  { href: '/templates', label: 'Template', icon: FileStack },
  { href: '/analytics', label: 'Analytics e report', icon: BarChart3 },
  { href: '/ai-assistant', label: 'Assistente AI', icon: Sparkles },
  { href: '/export-center', label: 'Export & Integration Center', icon: Share2 },
  { href: '/settings', label: 'Impostazioni', icon: Settings },
];

export function AppShell({
  user,
  children,
}: {
  user: SessionPayload;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-68 bg-white border-r border-slate-200 flex flex-col transition-transform lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <span className="text-base font-semibold tracking-tight text-slate-900">
              HR Development Hub
            </span>
            <p className="text-[11px] text-slate-500">Area Risorse Umane</p>
          </div>
          <button
            className="lg:hidden p-1.5 rounded-md text-slate-500 hover:bg-slate-100"
            onClick={() => setMobileOpen(false)}
            aria-label="Chiudi menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-0.5">
          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                  active
                    ? 'bg-slate-900 text-white font-medium'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 bg-slate-50/70">
          <div className="px-2 py-1.5 mb-2">
            <p className="text-xs font-medium text-slate-900 truncate">{user.name}</p>
            <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
            <span className="inline-block mt-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
              {user.role === 'SUPER_ADMIN_HR' ? 'Super Admin HR' : 'HR Specialist'}
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Esci</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between">
          <button
            className="lg:hidden p-2 rounded-md text-slate-600 hover:bg-slate-100"
            onClick={() => setMobileOpen(true)}
            aria-label="Apri menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="text-xs text-slate-500 hidden sm:block">
            Standardizzare il metodo, non le persone.
          </div>
          <div className="text-xs text-slate-500">
            Complementare a <span className="font-medium text-slate-700">Factorial</span> &{' '}
            <span className="font-medium text-slate-700">Factorial One</span>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
