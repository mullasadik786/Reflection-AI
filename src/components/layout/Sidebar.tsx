import React, { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { 
  Sparkles, 
  BookOpen, 
  History, 
  Target, 
  BarChart3, 
  Brain, 
  FolderLock, 
  Settings, 
  Plus,
  ShieldCheck,
  Star
} from 'lucide-react';
import { api } from '../../lib/api';
import { Conversation } from '../../types';

export interface SidebarProps {
  isOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onCloseMobile }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [recentConversations, setRecentConversations] = useState<Conversation[]>([]);

  useEffect(() => {
    let isMounted = true;
    api.getConversations().then(convs => {
      if (isMounted) {
        setRecentConversations(convs.slice(0, 5));
      }
    }).catch(err => {
      console.warn('Recent conversations load notice:', err);
    });

    return () => { isMounted = false; };
  }, [location.pathname]);

  const navItems = [
    { to: '/dashboard', label: 'Reflection Dashboard', icon: Sparkles },
    { to: '/history', label: 'Journal History', icon: History },
    { to: '/goals', label: 'Personal Goals', icon: Target },
    { to: '/insights', label: 'Reflection Insights', icon: BarChart3 },
    { to: '/memories', label: 'AI Memories', icon: Brain },
    { to: '/documents', label: 'Document Vault', icon: FolderLock },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-zinc-950/50 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed top-16 bottom-0 left-0 z-40 flex w-64 flex-col border-r border-[#E5E3D8] bg-[#F5F4EE] p-5 transition-transform duration-200 dark:border-[#2D2D26] dark:bg-[#1C1C18] lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* New Reflection CTA */}
        <button
          onClick={() => {
            navigate('/dashboard');
            onCloseMobile();
          }}
          className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#5A5A40] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#484833] transition-all cursor-pointer mb-5 shadow-[#5A5A40]/15"
        >
          <Plus className="w-4 h-4" />
          <span>+ New Reflection</span>
        </button>

        {/* Navigation Links */}
        <nav className="space-y-1">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = location.pathname === item.to;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onCloseMobile}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-[#E8E7DD] text-[#5A5A40] dark:bg-[#282820] dark:text-[#EDECE4] font-semibold'
                    : 'text-[#706F5E] hover:bg-[#E8E7DD]/60 hover:text-[#34342F] dark:text-[#A5A390] dark:hover:bg-[#24241E] dark:hover:text-[#EDECE4]'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-[#5A5A40] dark:text-[#EDECE4]' : 'text-[#8A8870]'}`} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Recent Reflections subsection */}
        {recentConversations.length > 0 && (
          <div className="mt-6 pt-4 border-t border-[#E5E3D8] dark:border-[#2D2D26] flex-1 overflow-y-auto">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#8A8870] dark:text-[#A5A390] mb-2">
              Recent Reflections
            </p>
            <div className="space-y-1">
              {recentConversations.map(c => (
                <button
                  key={c.id}
                  onClick={() => {
                    navigate(`/journal/${c.id}`);
                    onCloseMobile();
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-xs text-[#706F5E] hover:bg-[#E8E7DD]/70 hover:text-[#34342F] dark:text-[#A5A390] dark:hover:bg-[#24241E] dark:hover:text-[#EDECE4] text-left truncate cursor-pointer transition-colors"
                >
                  <span className="truncate">{c.title || 'Untitled Reflection'}</span>
                  {c.favorite && <Star className="w-3 h-3 text-amber-600 shrink-0 fill-amber-600" />}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Privacy footer pill */}
        <div className="mt-auto pt-4 border-t border-[#E5E3D8] dark:border-[#2D2D26]">
          <NavLink
            to="/privacy"
            onClick={onCloseMobile}
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] text-[#706F5E] hover:text-[#34342F] dark:text-[#A5A390] dark:hover:text-[#EDECE4] transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#5A6D40] dark:text-[#A7C87D]" />
            <span>Private & Owner-Isolated</span>
          </NavLink>
        </div>
      </aside>
    </>
  );
};
