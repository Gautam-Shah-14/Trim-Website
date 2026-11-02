"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV } from "@/lib/site";
import { CloseIcon, MenuIcon, MoonIcon, SunIcon } from "./Icons";

function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    const current = document.documentElement.dataset.theme;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing with DOM state set by the pre-paint script
    setTheme(current === "dark" || (!current && matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light");
  }, []);
  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("trim-theme", next);
    } catch {
      /* storage unavailable: theme still applies for this visit */
    }
  };
  return (
    <button type="button" className="icon-btn" onClick={toggle} aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}>
      {theme === "dark" ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- close the menu after navigation
    setOpen(false);
  }, [pathname]);

  const current = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href)) ? "page" : undefined;

  return (
    <header className="site-header">
      <div className="container bar">
        <Link href="/" className="brand" aria-label="Trim home">
          <Image className="theme-light-only" src="/brand/lockup-light.png" alt="" width={140} height={36} priority style={{ height: 36, width: "auto" }} />
          <Image className="theme-dark-only" src="/brand/lockup-dark.png" alt="" width={140} height={36} priority style={{ height: 36, width: "auto" }} />
        </Link>
        <nav className="nav" aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={current(n.href)}>{n.label}</Link>
          ))}
        </nav>
        <div className="header-actions">
          <ThemeToggle />
          <Link href="/login" className="btn btn-secondary btn-sm desktop-only">Sign in</Link>
          <Link href="/register" className="btn btn-primary btn-sm hide-xs">Register salon</Link>
          <button
            type="button" className="icon-btn menu-btn" aria-expanded={open} aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((o) => !o)}
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" className="mobile-nav" aria-label="Mobile">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={current(n.href)}>{n.label}</Link>
          ))}
          <Link href="/register" aria-current={current("/register")}>Register your salon</Link>
          <Link href="/login" aria-current={current("/login")}>Sign in</Link>
        </nav>
      )}
    </header>
  );
}
