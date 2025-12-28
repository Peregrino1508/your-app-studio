import { Search, Bell, User, Menu } from "lucide-react";
import { useState } from "react";
import { useAppSettings } from "@/hooks/useAppSettings";
import AppSidebar from "./AppSidebar";

interface HeaderProps {
  onSearch?: (query: string) => void;
}

const Header = ({ onSearch }: HeaderProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { settings } = useAppSettings();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch?.(searchQuery);
  };

  const handleInputChange = (value: string) => {
    setSearchQuery(value);
    onSearch?.(value);
  };

  return (
    <>
      <AppSidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
      
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
        <div className="flex items-center justify-between h-14 px-4">
          {/* Logo */}
          <div className="flex items-center gap-4">
            <button 
              className="p-2 hover:bg-accent rounded-full transition-colors"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu className="w-5 h-5 text-foreground" />
            </button>
            <div className="flex items-center gap-2">
              {settings.platform_logo ? (
                <img 
                  src={settings.platform_logo} 
                  alt={settings.platform_name} 
                  className="h-8 max-w-[120px] object-contain"
                />
              ) : (
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <span className="text-primary-foreground font-bold text-sm">▶</span>
                </div>
              )}
              <span className="text-lg font-semibold text-foreground hidden sm:block">
                {settings.platform_name}
              </span>
            </div>
          </div>

          {/* Search - Desktop */}
          <form 
            onSubmit={handleSearch}
            className="hidden sm:flex flex-1 max-w-xl mx-4"
          >
            <div className="flex w-full">
              <input
                type="text"
                placeholder="Pesquisar"
                value={searchQuery}
                onChange={(e) => handleInputChange(e.target.value)}
                className="flex-1 bg-secondary border border-border rounded-l-full px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
              />
              <button 
                type="submit"
                className="px-5 bg-accent border border-l-0 border-border rounded-r-full hover:bg-accent/80 transition-colors"
              >
                <Search className="w-5 h-5 text-foreground" />
              </button>
            </div>
          </form>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button 
              className="sm:hidden p-2 hover:bg-accent rounded-full transition-colors"
              onClick={() => setIsSearchOpen(!isSearchOpen)}
            >
              <Search className="w-5 h-5 text-foreground" />
            </button>
            <button className="p-2 hover:bg-accent rounded-full transition-colors">
              <Bell className="w-5 h-5 text-foreground" />
            </button>
            <button className="w-8 h-8 bg-primary rounded-full flex items-center justify-center hover:opacity-90 transition-opacity">
              <User className="w-4 h-4 text-primary-foreground" />
            </button>
          </div>
        </div>

        {/* Mobile Search */}
        {isSearchOpen && (
          <form 
            onSubmit={handleSearch}
            className="sm:hidden px-4 pb-3 animate-fade-in"
          >
            <div className="flex w-full">
              <input
                type="text"
                placeholder="Pesquisar"
                value={searchQuery}
                onChange={(e) => handleInputChange(e.target.value)}
                className="flex-1 bg-secondary border border-border rounded-l-full px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
                autoFocus
              />
              <button 
                type="submit"
                className="px-5 bg-accent border border-l-0 border-border rounded-r-full"
              >
                <Search className="w-5 h-5 text-foreground" />
              </button>
            </div>
          </form>
        )}
      </header>
    </>
  );
};

export default Header;
