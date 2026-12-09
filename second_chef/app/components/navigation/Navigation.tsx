"use client";

import { useEffect, useRef, useState } from "react";
import { navItems, type Route } from "@/app/lib/demo-data";
import { useChef } from "../SecondChefProvider";

const links: { route: Route; label: string; short: string }[] = [
  { route: "home", label: "Kezdőlap", short: "Kezdőlap" },
  ...navItems.map(item => ({
    route: item.route as Route,
    label: item.route === "shopping" ? "Bevásárlólista" : item.label,
    short: item.label,
  })),
];

// One masthead for every view: on the magazine cover it sits transparent over the photo, everywhere else it is paper.
export function SiteHeader() {
  const { route, setSearch, setFilter, notify, favorites, shopping, account } = useChef();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const searchButton = useRef<HTMLButtonElement>(null);
  const searchDialog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [route]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [route]);
  useEffect(() => {
    document.body.classList.toggle("menu-open", menuOpen);
    document.body.classList.toggle("search-open", searchOpen);
    if (searchOpen) input.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setSearchOpen(false);
        searchButton.current?.focus();
      }
      if (event.key === "Tab" && searchOpen) {
        const controls = searchDialog.current?.querySelectorAll<HTMLElement>("button, input");
        if (!controls?.length) return;
        const first = controls[0],
          last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.classList.remove("menu-open", "search-open");
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen, searchOpen]);
  function performSearch(value: string) {
    const term = value.trim().toLocaleLowerCase("hu");
    setFilter(term.includes("fehérje") ? "high-protein" : term.includes("gyors") ? "quick" : "all");
    setSearch(term.includes("fehérje") || term.includes("gyors") ? "" : value.trim());
    setSearchOpen(false);
    searchButton.current?.focus();
    window.location.hash = "discover";
    notify(`Találatok: ${value}`);
  }
  const counts: Partial<Record<Route, number>> = {
    favorites: favorites.length,
    shopping: shopping.filter(item => !item.bought).length,
  };
  const overCover = route === "home" && !scrolled && !menuOpen;
  return (
    <>
      {/* The views live behind hash routes, so the skip link moves focus itself instead of changing the hash. */}
      <a className="skip-link" href="#fo-tartalom" onClick={event => {
        event.preventDefault();
        document.getElementById("fo-tartalom")?.focus();
      }}>Ugrás a tartalomra</a>
      <header className={`sc-header${overCover ? " is-over-cover" : ""}${menuOpen ? " is-menu-open" : ""}`}>
        <a className="sc-brand" href="#home" aria-label="Second Chef kezdőlap">
          <span className="sc-brand__mark" aria-hidden="true"><i /><i /></span>
          <span className="sc-brand__word">Second <em>Chef</em></span>
        </a>
        <nav className="sc-nav" aria-label="Fő navigáció">
          {links.map(link => (
            <a key={link.route} href={`#${link.route}`} className={route === link.route ? "is-active" : ""}
              aria-current={route === link.route ? "page" : undefined}>
              {link.short}
              {!!counts[link.route] && <span className="sc-count"><span className="sr-only">, </span>{counts[link.route]}</span>}
            </a>
          ))}
        </nav>
        <div className="sc-actions">
          <button ref={searchButton} type="button" className="sc-search" aria-label="Keresés megnyitása"
            onClick={() => { setMenuOpen(false); setSearchOpen(true); }}>
            <span aria-hidden="true">⌕</span><span className="sc-search__label" aria-hidden="true">Keresés</span>
          </button>
          <a className={`sc-account${route === "account" ? " is-active" : ""}`} href="#account"
            aria-current={route === "account" ? "page" : undefined}
            aria-label={account ? `Fiókom: ${account.email}` : "Bejelentkezés vagy regisztráció"}>
            <span className={`sc-account__avatar${account ? "" : " is-guest"}`} aria-hidden="true">
              {account ? account.email[0].toUpperCase() : (
                <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" strokeLinecap="round" />
                </svg>
              )}
            </span>
            <span className="sc-account__label" aria-hidden="true">{account ? "Fiókom" : "Belépés"}</span>
          </a>
          <a className="sc-cta" href="#discover">Mit főzzek?</a>
          <button type="button" className="sc-menu" aria-label={menuOpen ? "Menü bezárása" : "Menü megnyitása"}
            aria-expanded={menuOpen} aria-controls="mobileMenu" onClick={() => setMenuOpen(open => !open)}>
            <span /><span />
          </button>
        </div>
      </header>
      <nav className={`sc-mobile-menu${menuOpen ? " open" : ""}`} id="mobileMenu" hidden={!menuOpen} aria-label="Mobil menü">
        {links.map((link, index) => (
          <a key={link.route} href={`#${link.route}`} className={route === link.route ? "is-active" : ""}
            onClick={() => setMenuOpen(false)}>
            <small>{String(index + 1).padStart(2, "0")}</small>
            {link.label}
            {!!counts[link.route] && <span className="sc-count">{counts[link.route]}</span>}
          </a>
        ))}
        <a href="#account" className={`sc-mobile-menu__account${route === "account" ? " is-active" : ""}`}
          onClick={() => setMenuOpen(false)}>
          <small>{String(links.length + 1).padStart(2, "0")}</small>
          {account ? `Fiókom · ${account.email}` : "Belépés / Regisztráció"}
        </a>
      </nav>
      <div
        ref={searchDialog}
        className={`search-overlay fixed z-300 inset-0 bg-deep text-cream flex flex-col items-center justify-center opacity-0 invisible [transition:.4s_var(--ease-chef)] p-7.5 [&.open]:opacity-100 [&.open]:visible [&_label]:font-display [&_label]:text-[clamp(2.5rem,7vw,6.5rem)] [&_label]:mb-7.5 [&_input]:w-[min(800px,100%)] [&_input]:border-0 [&_input]:[border-bottom:2px_solid_rgba(255,255,255,.5)] [&_input]:bg-transparent [&_input]:text-white [&_input]:py-5 [&_input]:px-0 [&_input]:text-[clamp(1.2rem,3vw,2rem)] [&_input]:[outline:none] [&_input::placeholder]:text-[rgba(255,255,255,.45)] [&[hidden]]:hidden ${searchOpen ? " open" : ""}`}
        hidden={!searchOpen}
        role="dialog"
        aria-modal="true"
        aria-labelledby="searchLabel"
      >
        <button
          className="close-search absolute top-6 right-7.5 border-0 bg-transparent text-white text-[3rem] cursor-pointer"
          aria-label="Keresés bezárása"
          onClick={() => {
            setSearchOpen(false);
            searchButton.current?.focus();
          }}
        >
          ×
        </button>
        <label id="searchLabel" htmlFor="globalSearch">
          Mit ennél ma?
        </label>
        <input
          ref={input}
          id="globalSearch"
          type="search"
          placeholder="pl. rizottó, lazac, gyors vacsora"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") performSearch(query);
          }}
        />
        <div className="search-suggestions w-[min(800px,100%)] flex gap-2.5 flex-wrap mt-6 [&_button]:[border:1px_solid_rgba(255,255,255,.25)] [&_button]:bg-transparent [&_button]:text-white [&_button]:rounded-full [&_button]:py-2.5 [&_button]:px-4 [&_button]:cursor-pointer">
          {["Gyors vacsora", "Magas fehérje", "Rizottó", "Lazac", "Desszert"].map((suggestion) => (
            <button
              key={suggestion}
              onClick={() => {
                setQuery(suggestion);
                performSearch(suggestion);
              }}
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

export function MobileAppNav() {
  const { route } = useChef();
  return (
    <nav className={`sc-tabbar${route !== "home" ? " show" : ""}`} aria-label="Mobil alkalmazás navigáció">
      {navItems.map((item) => (
        <a
          key={item.route}
          href={`#${item.route}`}
          className={route === item.route ? "active" : ""}
          aria-current={route === item.route ? "page" : undefined}
        >
          <span aria-hidden="true">{item.icon}</span>
          {item.label}
        </a>
      ))}
    </nav>
  );
}
