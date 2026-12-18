import { useState } from 'react';
import { Menu, Bell, User, LogOut, Check, X } from 'lucide-react';

interface HeaderProps {
  onMenuClick: () => void;
  userName: string;
  userRole: string;
  onUserChange: (userName: string, userRole: string) => void;
}

export default function Header({ onMenuClick, userName, userRole, onUserChange }: HeaderProps) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(userName);
  const [role, setRole] = useState(userRole);
  const [saving, setSaving] = useState(false);

  const startEdit = () => {
    setName(userName);
    setRole(userRole);
    setEditing(true);
  };

  const handleSave = () => {
    if (!name.trim()) return;
    setSaving(true);
    const trimmedName = name.trim();
    const trimmedRole = role.trim() || 'Operador';
    onUserChange(trimmedName, trimmedRole);
    setEditing(false);
    setSaving(false);
  };

  return (
    <header className="bg-white border-b border-neutral-200">
      <div className="flex items-center justify-between h-20 px-6">
        {/* Left side */}
        <div className="flex items-center gap-4">
          <button
            onClick={onMenuClick}
            className="md:hidden p-2 hover:bg-neutral-100 rounded transition-colors"
          >
            <Menu size={24} className="text-neutral-700" />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-neutral-900 rounded flex items-center justify-center text-white font-serif font-bold text-sm">
              SCS
            </div>
            <div>
              <h2 className="text-lg font-serif font-bold text-neutral-900">Speed Camera System</h2>
              <p className="text-xs text-neutral-500">Traffic Enforcement</p>
            </div>
          </div>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-6">
          {/* Notification Bell */}
          <button className="relative p-2 hover:bg-neutral-100 rounded transition-colors group">
            <Bell size={20} className="text-neutral-500 group-hover:text-neutral-800 transition-colors" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-600 rounded-full"></span>
          </button>

          {/* User Menu */}
          {editing ? (
            <div className="flex items-center gap-2 pl-6 border-l border-neutral-200">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nome do utilizador"
                className="w-36 px-3 py-2 text-sm border border-neutral-300 rounded focus:outline-none focus:border-neutral-900 transition-colors"
                autoFocus
              />
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Função"
                className="w-36 px-3 py-2 text-sm border border-neutral-300 rounded focus:outline-none focus:border-neutral-900 transition-colors"
              />
              <button
                onClick={handleSave}
                disabled={saving || !name.trim()}
                className="p-2 bg-neutral-900 text-white rounded hover:bg-neutral-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                title="Guardar"
              >
                <Check size={18} />
              </button>
              <button
                onClick={() => setEditing(false)}
                className="p-2 bg-neutral-100 text-neutral-600 rounded hover:bg-neutral-200 transition-colors"
                title="Cancelar"
              >
                <X size={18} />
              </button>
            </div>
          ) : (
            <button
              onClick={startEdit}
              className="flex items-center gap-3 pl-6 border-l border-neutral-200 group cursor-pointer"
              title="Alterar utilizador"
            >
              <div className="text-right">
                <p className="text-sm font-semibold text-neutral-900 group-hover:text-neutral-600 transition-colors">
                  {userName}
                </p>
                <p className="text-xs text-neutral-500">{userRole}</p>
              </div>
              <div className="relative">
                <div className="w-10 h-10 bg-neutral-200 rounded-full flex items-center justify-center text-neutral-900 font-serif font-semibold group-hover:bg-neutral-300 transition-colors">
                  {userName.trim().charAt(0).toUpperCase() || 'U'}
                </div>
                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-white border border-neutral-200 rounded-full flex items-center justify-center">
                  <User size={9} className="text-neutral-600" />
                </div>
              </div>
            </button>
          )}

          {/* Session button (login removed for now) */}
          <button
            onClick={() => {
              const first = userName.trim().split(/\s+/)[0] || 'Admin';
              alert(`Sessão de ${first}. O login está desativado nesta versão.`);
            }}
            title="Sessão"
            className="p-2 hover:bg-neutral-100 rounded transition-colors group"
          >
            <LogOut size={18} className="text-neutral-300 group-hover:text-neutral-500 transition-colors" />
          </button>
        </div>
      </div>
    </header>
  );
}
