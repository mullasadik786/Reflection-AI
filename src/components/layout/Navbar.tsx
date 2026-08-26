import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { 
  Sparkles, 
  Menu, 
  X, 
  LogOut, 
  Settings, 
  Shield, 
  User, 
  Moon, 
  Sun,
  Plus
} from 'lucide-react';
import { Button } from '../common/Button';

export interface NavbarProps {
  onToggleSidebar?: () => void;
  isSidebarOpen?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ onToggleSidebar, isSidebarOpen }) => {
  const { user, profile, signOut } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/');
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-[#F0EFE8] bg-[#FDFCF8]/95 px-4 backdrop-blur-xs dark:border-[#2D2D26] dark:bg-[#1C1C18]/95 sm:px-6">
      <div className="flex items-center gap-3">
        {user && onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            className="flex items-center justify-center p-2 rounded-lg text-[#706F5E] hover:bg-[#F5F4EE] hover:text-[#34342F] dark:text-[#A5A390] dark:hover:bg-[#282822] dark:hover:text-[#EDECE4] lg:hidden cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        )}

        <Link to={user ? "/dashboard" : "/"} className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5A5A40] text-white shadow-xs transition-transform group-hover:scale-105">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="text-base font-semibold tracking-tight text-[#4A4A38] dark:text-[#EDECE4]">
              Reflection AI
            </span>
          </div>
        </Link>
      </div>

      <div className="flex items-center gap-3">
        {user ? (
          <>
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate('/dashboard')}
              leftIcon={<Plus className="w-4 h-4" />}
              className="hidden sm:inline-flex"
            >
              New Reflection
            </Button>

            {/* Profile Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 rounded-full p-1 text-[#4A4A38] hover:bg-[#F5F4EE] dark:text-[#EDECE4] dark:hover:bg-[#282822] transition-colors cursor-pointer"
                aria-expanded={dropdownOpen}
                aria-haspopup="true"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User Avatar'}
                    referrerPolicy="no-referrer"
                    className="h-8 w-8 rounded-full border border-[#E5E3D8] dark:border-[#383830] object-cover"
                  />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#5A5A40] text-xs font-semibold text-white">
                    {(user.displayName || user.email || 'U')[0].toUpperCase()}
                  </div>
                )}
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 origin-top-right rounded-xl border border-[#E5E3D8] bg-white py-1.5 shadow-xl dark:border-[#2D2D26] dark:bg-[#1C1C18] z-50">
                  <div className="border-b border-[#F0EFE8] px-4 py-2.5 dark:border-[#2D2D26]">
                    <p className="text-xs font-semibold text-[#4A4A38] dark:text-[#EDECE4] truncate">
                      {user.displayName || 'Reflector'}
                    </p>
                    <p className="text-xs text-[#8A8870] dark:text-[#A5A390] truncate">
                      {user.email}
                    </p>
                  </div>

                  <Link
                    to="/settings"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs text-[#4A4A38] hover:bg-[#F5F4EE] dark:text-[#EDECE4] dark:hover:bg-[#282822] transition-colors"
                  >
                    <Settings className="w-4 h-4 text-[#706F5E]" />
                    <span>Settings & Preferences</span>
                  </Link>

                  <Link
                    to="/privacy"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs text-[#4A4A38] hover:bg-[#F5F4EE] dark:text-[#EDECE4] dark:hover:bg-[#282822] transition-colors"
                  >
                    <Shield className="w-4 h-4 text-[#706F5E]" />
                    <span>Privacy & Security</span>
                  </Link>

                  <div className="border-t border-[#F0EFE8] my-1 dark:border-[#2D2D26]" />

                  <button
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-xs text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex items-center gap-3">
            <Link to="/privacy" className="text-xs font-medium text-[#706F5E] hover:text-[#34342F] dark:text-[#A5A390] dark:hover:text-[#EDECE4] hidden sm:inline-block">
              Privacy
            </Link>
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate('/login')}
            >
              Sign In
            </Button>
          </div>
        )}
      </div>
    </header>
  );
};
