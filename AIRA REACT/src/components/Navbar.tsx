import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { Eye, Menu, X } from 'lucide-react';
import { useState } from 'react';

export const Navbar = () => {
  const { isAuthenticated, logout, user } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
  };

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/#features', label: 'Features' },
    { href: '/#contact', label: 'About' },
    { href: '/#contact', label: 'Contact' },
  ];

  return (
    <nav className="fixed top-0 w-full z-50 bg-background/80 backdrop-blur-xl border-b border-border/50 animate-fade-in">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-3 group animate-scale-up">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-primary to-secondary rounded-xl blur animate-pulse-glow opacity-30" />
              <div className="relative p-3 bg-gradient-to-r from-primary to-secondary rounded-xl hover-lift">
                <Eye className="w-6 h-6 text-primary-foreground" />
              </div>
            </div>
            <div className="relative">
              <span className="text-2xl font-bold text-gradient-hero">AIRA</span>
              <div className="absolute -bottom-1 left-0 w-full h-0.5 bg-gradient-to-r from-primary to-secondary scale-x-0 group-hover:scale-x-100 transition-transform duration-500" />
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            {!isAuthenticated ? (
              <>
                {navLinks.map((link, index) => (
                  <a
                    key={link.href}
                    href={link.href}
                    className={`nav-link animate-fade-up stagger-${index + 1}`}
                  >
                    {link.label}
                  </a>
                ))}
                <div className="flex items-center space-x-3 animate-fade-up stagger-5">
                  <Link to="/login">
                    <Button className="btn-hero">
                      Explore
                    </Button>
                  </Link>
                </div>
              </>
            ) : (
              <>
                <Link to="/dashboard" className="animate-fade-up stagger-1">
                  <Button variant="ghost" className="nav-link font-medium">
                    Dashboard
                  </Button>
                </Link>
                <div className="animate-fade-up stagger-2 px-4 py-2 bg-muted/30 backdrop-blur-md rounded-lg border border-border/50">
                  <span className="text-sm text-muted-foreground">Welcome, </span>
                  <span className="text-sm font-medium text-gradient-hero">{user?.name}</span>
                </div>
                <Button 
                  variant="ghost" 
                  onClick={handleLogout} 
                  className="nav-link font-medium hover:text-destructive animate-fade-up stagger-3"
                >
                  Logout
                </Button>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden p-3 rounded-xl bg-muted/20 backdrop-blur-md hover:bg-muted/30 transition-all duration-300 hover-lift animate-scale-up"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            <div className="relative w-6 h-6">
              <span className={`absolute top-0 left-0 w-6 h-0.5 bg-foreground transition-all duration-300 ${mobileMenuOpen ? 'rotate-45 top-2.5' : ''}`} />
              <span className={`absolute top-2.5 left-0 w-6 h-0.5 bg-foreground transition-all duration-300 ${mobileMenuOpen ? 'opacity-0' : ''}`} />
              <span className={`absolute bottom-0 left-0 w-6 h-0.5 bg-foreground transition-all duration-300 ${mobileMenuOpen ? '-rotate-45 bottom-2.5' : ''}`} />
            </div>
          </button>
        </div>

        {/* Enhanced Mobile Menu */}
        <div className={`md:hidden overflow-hidden transition-all duration-500 ${mobileMenuOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
          <div className="mt-6 p-6 bg-card/80 backdrop-blur-xl border border-border/50 rounded-2xl shadow-elegant">
            <div className="flex flex-col space-y-4">
              {!isAuthenticated ? (
                <>
                  {navLinks.map((link, index) => (
                    <a
                      key={link.href}
                      href={link.href}
                      className={`nav-link text-center animate-slide-up stagger-${index + 1}`}
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      {link.label}
                    </a>
                  ))}
                  <div className="flex flex-col space-y-3 pt-4 border-t border-border/30">
                    <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                      <Button variant="ghost" className="w-full nav-link animate-slide-up stagger-5">
                        Explore
                      </Button>
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="ghost" className="w-full nav-link animate-slide-up stagger-1">
                      Dashboard
                    </Button>
                  </Link>
                  <div className="py-3 px-4 bg-muted/20 rounded-lg text-center animate-slide-up stagger-2">
                    <span className="text-muted-foreground">Welcome, </span>
                    <span className="font-medium text-gradient-hero">{user?.name}</span>
                  </div>
                  <Button 
                    variant="ghost" 
                    onClick={handleLogout} 
                    className="w-full nav-link hover:text-destructive animate-slide-up stagger-3"
                  >
                    Logout
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};