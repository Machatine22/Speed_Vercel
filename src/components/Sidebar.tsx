import { LayoutDashboard, Map, BarChart3, Settings, FileText, ScanLine } from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onNavigate?: (page: 'dashboard' | 'registros' | 'relatorios' | 'maps') => void;
  currentPage?: 'dashboard' | 'registros' | 'relatorios' | 'maps';
}

export default function Sidebar({ isOpen, onNavigate, currentPage = 'dashboard' }: SidebarProps) {
  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', key: 'dashboard' as const },
    { icon: Map, label: 'Mapa', key: 'maps' as const },
    { icon: FileText, label: 'Registos', key: 'registros' as const },
    { icon: BarChart3, label: 'Relatórios', key: 'relatorios' as const },
    { icon: Settings, label: 'Definições', key: 'dashboard' as const },
  ];

  const isActive = (key: string) => {
    return currentPage === key;
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`${
          isOpen ? 'w-64' : 'w-20'
        } bg-white text-neutral-900 transition-all duration-300 hidden md:flex flex-col border-r border-neutral-200`}
      >
        {/* Logo */}
        <div className="px-6 py-8 border-b border-neutral-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-neutral-900 rounded flex items-center justify-center flex-shrink-0">
              <ScanLine size={20} className="text-white" />
            </div>
            {isOpen && (
              <div>
                <h1 className="font-serif font-bold text-base leading-tight">Speed Camera System</h1>
                <p className="text-xs text-neutral-500">Traffic Enforcement</p>
              </div>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-8 space-y-1">
          {menuItems.map((item) => (
            <button
              key={item.label}
              onClick={() => onNavigate?.(item.key)}
              className={`w-full flex items-center gap-4 px-4 py-2.5 rounded transition-all duration-200 group text-left ${
                isActive(item.key)
                  ? 'bg-neutral-100 text-neutral-900 font-semibold'
                  : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
              }`}
            >
              <item.icon size={20} className={`flex-shrink-0 ${isActive(item.key) ? 'text-neutral-900' : 'text-neutral-400 group-hover:text-neutral-700'} transition-colors`} />
              {isOpen && <span className="text-sm">{item.label}</span>}
            </button>
          ))}
        </nav>

        {/* Footer */}
        {isOpen && (
          <div className="px-6 py-6 border-t border-neutral-200">
            <p className="text-xs text-neutral-500 leading-relaxed">
              Sistema de Deteção de Excesso de Velocidade
            </p>
            <p className="text-xs text-neutral-400 mt-2">v1.0</p>
          </div>
        )}
      </aside>
    </>
  );
}
