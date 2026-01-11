import { Search, Menu, Sun, Moon } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppSettings } from "@/hooks/useAppSettings";
import { useTheme } from "@/hooks/useTheme";
import AppSidebar from "./AppSidebar";
import r6tubeLogo from "@/assets/r6tube-logo.png";

interface HeaderProps {
  onSearch?: (query: string) => void;
  showManager?: boolean;
  onToggleManager?: () => void;
  onGoHome?: () => void;
  hideSearch?: boolean;
}

const Header = ({ onSearch, showManager, onToggleManager, onGoHome, hideSearch }: HeaderProps) => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { settings } = useAppSettings();
  const { theme, toggleTheme } = useTheme();

  const handleLogoClick = () => {
    navigate("/");
  };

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
      <AppSidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
        showManager={showManager}
        onToggleManager={onToggleManager}
        onGoHome={onGoHome}
      />
      
      <header className="sticky top-0 z-40 bg-secondary/50 backdrop-blur-sm border-b border-border">
        <div className="flex items-center justify-between h-14 px-4">
          {/* Logo */}
          <div className="flex items-center gap-4">
            <button 
              className="p-2 hover:bg-accent rounded-full transition-colors"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu className="w-5 h-5 text-foreground" />
            </button>
            <button 
              onClick={handleLogoClick}
              className="flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer"
            >
              <img 
                src={settings.platform_logo || r6tubeLogo} 
                alt={settings.platform_name} 
                className="h-10 max-w-[80px] object-contain"
              />
              <span className="text-base sm:text-lg font-semibold text-foreground">
                {settings.platform_name}
              </span>
            </button>
          </div>

          {/* Search - Desktop */}
          {!hideSearch && (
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
          )}

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button 
              className="p-2 hover:bg-accent rounded-full transition-colors"
              onClick={toggleTheme}
              title={theme === "dark" ? "Modo claro" : "Modo escuro"}
            >
              {theme === "dark" ? (
                <Sun className="w-5 h-5 text-foreground" />
              ) : (
                <Moon className="w-5 h-5 text-foreground" />
              )}
            </button>
            {!hideSearch && (
              <button 
                className="sm:hidden p-2 hover:bg-accent rounded-full transition-colors"
                onClick={() => setIsSearchOpen(!isSearchOpen)}
              >
                <Search className="w-5 h-5 text-foreground" />
              </button>
            )}
          </div>
        </div>

        {/* Mobile Search */}
        {isSearchOpen && !hideSearch && (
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
