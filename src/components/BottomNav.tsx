import { Home, Search, PlusSquare, Library, User } from "lucide-react";

interface BottomNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const BottomNav = ({ activeTab, onTabChange }: BottomNavProps) => {
  const navItems = [
    { id: "home", icon: Home, label: "Início" },
    { id: "shorts", icon: Search, label: "Buscar" },
    { id: "create", icon: PlusSquare, label: "" },
    { id: "subscriptions", icon: Library, label: "Biblioteca" },
    { id: "profile", icon: User, label: "Você" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background border-t border-border safe-area-inset-bottom">
      <div className="flex items-center justify-around h-14">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onTabChange(item.id)}
            className={`nav-item ${activeTab === item.id ? "nav-item-active" : ""} ${
              item.id === "create" ? "relative" : ""
            }`}
          >
            {item.id === "create" ? (
              <div className="w-10 h-7 bg-primary rounded-lg flex items-center justify-center">
                <item.icon className="w-5 h-5 text-primary-foreground" />
              </div>
            ) : (
              <>
                <item.icon className="w-5 h-5" />
                <span className="text-[10px]">{item.label}</span>
              </>
            )}
          </button>
        ))}
      </div>
    </nav>
  );
};

export default BottomNav;
