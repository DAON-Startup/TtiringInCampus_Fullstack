import { ReactNode } from "react";
import { BottomNav } from "./bottom-nav";
import { Link, useLocation } from "wouter";
import { ChevronLeft } from "lucide-react";
import { Button } from "./ui/button";

interface LayoutProps {
  children: ReactNode;
  title?: string;
  showBack?: boolean;
  hideBottomNav?: boolean;
}

export function Layout({ children, title, showBack, hideBottomNav }: LayoutProps) {
  const [, setLocation] = useLocation();

  return (
    <div className="mx-auto w-full max-w-md h-[100dvh] bg-background shadow-xl flex flex-col relative overflow-hidden border-x border-border/40">
      {(title || showBack) && (
        <header className="sticky top-0 z-50 flex items-center justify-center h-14 border-b border-border/50 bg-background/80 backdrop-blur-md px-4">
          {showBack && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute left-2 text-muted-foreground"
              onClick={() => window.history.back()}
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>
          )}
          {title && <h1 className="text-lg font-bold truncate px-10">{title}</h1>}
        </header>
      )}
      
      <main className={`flex-1 overflow-y-auto ${!hideBottomNav ? "pb-16" : ""}`}>
        {children}
      </main>

      {!hideBottomNav && <BottomNav />}
    </div>
  );
}
