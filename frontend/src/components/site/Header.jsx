import { useState } from 'react';
import { api } from "@/lib/api";
import { Link, useNavigate } from "@/lib/router";
import { useTranslation } from "react-i18next";
import { Heart, Languages, LayoutDashboard, LogOut, Menu, Moon, Scale, Sun, UserCog } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SignInButtons } from "@/components/site/AuthControls";
import { useAppState, useUser } from "@/lib/app-state";
import { Logo } from "./Logo";
const linkClass = "rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground data-[status=active]:text-foreground";
function NavLinks({ onNavigate, vertical = false }) {
  const { t } = useTranslation();
  const cls = vertical ? `${linkClass} block text-base` : linkClass;
  return (<>
    <Link to="/" className={cls} activeOptions={{ exact: true }} {...(onNavigate ? { onClick: onNavigate } : {})}>{t("nav.home")}</Link>
    <Link to="/search" search={{ stay: "short", category: "hotel" }} className={cls} {...(onNavigate ? { onClick: onNavigate } : {})}>{t("nav.hotels")}</Link>
    <Link to="/search" search={{ stay: "long", category: "pg,hostel" }} className={cls} {...(onNavigate ? { onClick: onNavigate } : {})}>{t("nav.pg")}</Link>
    <Link to="/search" search={{ stay: "long", category: "room,shared_room" }} className={cls} {...(onNavigate ? { onClick: onNavigate } : {})}>{t("nav.rooms")}</Link>
    <Link to="/search" search={{ stay: "long", category: "flat,house" }} className={cls} {...(onNavigate ? { onClick: onNavigate } : {})}>{t("nav.flats")}</Link>
    <Link to="/search" className={cls} activeOptions={{ exact: true, includeSearch: true }} {...(onNavigate ? { onClick: onNavigate } : {})}>{t("nav.explore")}</Link>
    <Link to="/offers" className={cls} {...(onNavigate ? { onClick: onNavigate } : {})}>{t("nav.offers")}</Link>
    <Link to="/list-your-property" className={cls} {...(onNavigate ? { onClick: onNavigate } : {})}>{t("nav.list")}</Link>
  </>);
}
function UserMenu() {
  const { t } = useTranslation();
  const { user } = useUser();
  const { lang } = useAppState();
  const navigate = useNavigate();
  if (!user)
    return null;
  const label = user.name || user.email || "Account";
  return (<DropdownMenu>
    <DropdownMenuTrigger asChild>
      <button type="button" aria-label="Account menu" className="flex size-9 items-center justify-center overflow-hidden rounded-full bg-primary text-sm font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
       {user.avatar_url ? (
    <img
        src={user.avatar_url}
        alt=""
        className="size-full object-cover"
    />
) : (
    label.slice(0, 1).toUpperCase()
)}
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="w-60">
      <DropdownMenuLabel className="truncate">{label}</DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem asChild><Link to="/dashboard"><LayoutDashboard />{t("nav.dashboard")}</Link></DropdownMenuItem>
      {user.roles?.includes("owner") && <DropdownMenuItem asChild><Link to="/owner">Owner dashboard</Link></DropdownMenuItem>}{user.roles?.includes("admin") && <DropdownMenuItem asChild><Link to="/admin">Admin dashboard</Link></DropdownMenuItem>}<DropdownMenuItem asChild><Link to="/wishlist"><Heart />{t("nav.wishlist")}</Link></DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onClick={() => {
        navigate({ to: "/account" });
      }}>
        <UserCog />{t("nav.account")}
      </DropdownMenuItem>
      <DropdownMenuItem onClick={() => {
        void api("/auth/logout", "POST").then(r => {
          if (r.error)
            toast.error(r.error.message);
          else
            window.location.assign("/");
        });
      }}>
        <LogOut />{t("nav.logout")}
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>);
}
export function Header() {

  const { t } = useTranslation();

  const [menuOpen, setMenuOpen] = useState(false);
  const { theme, toggleTheme, lang, setLang, compare } = useAppState();
  const { user, isPending } = useUser();
  return (<header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
    <div className="container-page flex h-16 items-center gap-2">
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="shrink-0" aria-label="Open menu"><Menu /></Button>
        </SheetTrigger>
        <SheetContent
          side="left"
          className="w-72 max-w-[90vw] overflow-y-auto p-6"
        >
          <SheetTitle><Logo /></SheetTitle>
          <nav className="mt-6 flex flex-col gap-1" aria-label="Main">
            <NavLinks
              vertical
              onNavigate={() => setMenuOpen(false)}
            />
            <Link
              to="/help"
              className={`${linkClass} block text-base`}
              onClick={() => setMenuOpen(false)}
            >
              {t("nav.help")}
            </Link>
          </nav>
        </SheetContent>
      </Sheet>
      <Link to="/" aria-label="StayPlex home" className="mr-2"><Logo /></Link>
      <nav className="hidden items-center 2xl:flex" aria-label="Main"><NavLinks /></nav>
      <div className="ml-auto flex items-center gap-1">
        {compare.length > 0 && (<Button asChild variant="ghost" size="sm" className="rounded-full">
          <Link to="/compare"><Scale /><span className="hidden sm:inline">{t("nav.compare")}</span> ({compare.length})</Link>
        </Button>)}
        <Button variant="ghost" size="sm" className="rounded-full" onClick={() => setLang(lang === "en" ? "hi" : "en")} aria-label={lang === "en" ? "हिंदी में देखें" : "Switch to English"}>
          <Languages />{lang === "en" ? "हिं" : "EN"}
        </Button>
        <Button variant="ghost" size="icon" className="rounded-full" onClick={toggleTheme} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}>
          {theme === "dark" ? <Sun /> : <Moon />}
        </Button>
        {user ? <UserMenu /> : !isPending && <SignInButtons locale={lang} callbackURL="/dashboard" errorCallbackURL="/sign-in" className="hidden items-center gap-2 sm:flex" />}
        {!user && !isPending && (<Button asChild size="sm" className="rounded-full sm:hidden"><Link to="/sign-in">{t("nav.login")}</Link></Button>)}
      </div>
    </div>
  </header>);
}
