"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import {
  Menu,
  Bell,
  X,
  LogIn,
} from "lucide-react";

import { Button } from "@/components/ui/button";

function Navbar() {
  const pathname = usePathname();
  const { isLoaded, isSignedIn } = useAuth();

  const [unreadCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    {
      href: "/chat",
      label: "Chat",
      match: (p: string) => p === "/chat" || p.startsWith("/chat/"),
    },
    {
      href: "/profile",
      label: "Profile",
      match: (p: string) => p === "/profile" || p.startsWith("/profile/"),
    },
  ];

  const renderNavLinks = (item: (typeof navItems)[number]) => {
    const isActive = item.match(pathname);

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setMobileMenuOpen(false)}
        className={`flex items-center rounded-full px-3 py-2 text-sm font-medium transition-colors ${
          isActive
            ? "bg-primary/20 text-primary shadow-sm"
            : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
        }`}
      >
        {item.label}
      </Link>
    );
  };

  if (!isLoaded) return null;

  return (
    <header className="sticky top-0 z-40 border-b border-sidebar-border bg-sidebar/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-6">

        {/* Logo and Desktop Navigation */}
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-lg font-bold text-sidebar-foreground"
          >
            <span className="bg-linear-to-r from-blue-500 to-purple-500 bg-clip-text font-extrabold text-transparent">
               Ace
            </span>
            <span>Forum</span>
          </Link>

          {isSignedIn && (
            <nav className="hidden items-center gap-1 md:flex">
              {navItems.map(renderNavLinks)}
            </nav>
          )}
        </div>

        {/* Right Navigation */}
        <div className="flex items-center gap-2 md:gap-4">

          {isSignedIn ? (
            <>
              {/* Notifications */}
              <Button
                size="icon"
                variant="ghost"
                className="relative h-9 w-9 text-muted-foreground"
              >
               <Link
                    href="/notifications"
                    aria-label="Notifications"
                    className="relative inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-accent"
                    >
                    <Bell className="h-4 w-4" />
                    </Link>
              </Button>

              {/* Mobile Menu Toggle */}
              <Button
                type="button"
                size="icon"
                variant="outline"
                onClick={() => setMobileMenuOpen((open) => !open)}
                className="md:hidden"
                aria-label="Toggle navigation menu"
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? (
                  <X className="h-4 w-4" />
                ) : (
                  <Menu className="h-4 w-4" />
                )}
              </Button>
            </>
          ) : (
            <Button>
              <Link
                href="/sign-in"
                className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
                >
                <LogIn className="mr-2 h-4 w-4" />
                Sign In
            </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Mobile Navigation */}
      {isSignedIn && mobileMenuOpen && (
        <div className="border-t border-sidebar-border bg-sidebar/90 md:hidden">
          <nav className="mx-auto flex max-w-6xl flex-col gap-1 px-4 pb-4 pt-2">
            {navItems.map(renderNavLinks)}
          </nav>
        </div>
      )}
    </header>
  );
}

export default Navbar;