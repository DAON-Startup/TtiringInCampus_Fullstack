import { Link, useLocation } from "wouter";
import { Home, MessageCircle, CheckSquare, Settings, BookmarkCheck } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/",         label: "홈",     icon: Home },
  { href: "/my",       label: "My공지", icon: BookmarkCheck },
  { href: "/chat",     label: "AI채팅", icon: MessageCircle },
  { href: "/todos",    label: "할일",   icon: CheckSquare },
  { href: "/settings", label: "설정",   icon: Settings },
];

export function BottomNav() {
  const [location] = useLocation();

  return (
    <nav className="absolute bottom-0 w-full h-16 bg-background border-t border-border flex items-center justify-around z-50">
      {navItems.map((item) => {
        const isActive =
          item.href === "/"
            ? location === "/"
            : location.startsWith(item.href);
        const Icon = item.icon;

        return (
          <Link key={item.href} href={item.href}>
            <div
              className={cn(
                "flex flex-col items-center justify-center w-full h-full gap-1 cursor-pointer transition-colors",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="w-5 h-5" strokeWidth={isActive ? 2.5 : 2} />
              <span className="text-[10px] font-medium">{item.label}</span>
            </div>
          </Link>
        );
      })}
    </nav>
  );
}
