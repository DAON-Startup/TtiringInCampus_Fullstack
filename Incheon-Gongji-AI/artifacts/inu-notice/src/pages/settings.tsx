import { Layout } from "@/components/layout";
import { Link, useLocation } from "wouter";
import { BellRing, Bookmark, ChevronRight, Sun, Moon, Monitor, UserRound, LogOut } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useTheme, Theme } from "@/providers/theme-provider";
import { useAuth } from "@/providers/auth-provider";
import { cn } from "@/lib/utils";

const THEMES: { value: Theme; label: string; icon: React.ElementType }[] = [
  { value: "light", label: "라이트", icon: Sun },
  { value: "dark",  label: "다크",   icon: Moon },
  { value: "auto",  label: "자동",   icon: Monitor },
];

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();

  const handleLogout = () => {
    logout();
    setLocation("/login");
  };

  return (
    <Layout title="설정">
      <div className="p-4 flex flex-col gap-6">

        {/* Profile section */}
        <section>
          <div className="mb-3 px-1">
            <h3 className="text-sm font-bold text-muted-foreground">프로필</h3>
          </div>
          <Link href="/settings/profile">
            <Card className="flex items-center gap-4 p-4 bg-background hover:bg-muted/50 transition-colors cursor-pointer">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary flex-shrink-0">
                <UserRound className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm truncate">{user?.name}</p>
                <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                <p className="text-xs text-muted-foreground">{user?.department} · {user?.studentId}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            </Card>
          </Link>
        </section>

        {/* Display section */}
        <section>
          <div className="mb-3 px-1">
            <h3 className="text-sm font-bold text-muted-foreground">디스플레이</h3>
          </div>
          <Card className="p-4 bg-background">
            <p className="text-sm font-medium mb-3">화면 모드</p>
            <div className="grid grid-cols-3 gap-2">
              {THEMES.map(({ value, label, icon: Icon }) => {
                const active = theme === value;
                return (
                  <button
                    key={value}
                    onClick={() => setTheme(value)}
                    className={cn(
                      "flex flex-col items-center gap-2 py-3 rounded-xl border-2 transition-all text-sm font-medium",
                      active
                        ? "border-primary bg-primary/5 text-primary"
                        : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                    )}
                  >
                    <Icon className="w-5 h-5" />
                    {label}
                  </button>
                );
              })}
            </div>
          </Card>
        </section>

        {/* My info section */}
        <section>
          <div className="mb-3 px-1">
            <h3 className="text-sm font-bold text-muted-foreground">내 정보</h3>
          </div>
          <Card className="flex flex-col overflow-hidden">
            <Link href="/bookmarks">
              <div className="flex items-center justify-between p-4 bg-background hover:bg-muted/50 transition-colors cursor-pointer border-b border-border">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                    <Bookmark className="w-4 h-4" />
                  </div>
                  <span className="font-medium text-sm">북마크한 공지</span>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </div>
            </Link>
            <Link href="/triggers">
              <div className="flex items-center justify-between p-4 bg-background hover:bg-muted/50 transition-colors cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                    <BellRing className="w-4 h-4" />
                  </div>
                  <span className="font-medium text-sm">키워드 알림 설정</span>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </div>
            </Link>
          </Card>
        </section>

        {/* App info */}
        <section>
          <div className="mb-3 px-1">
            <h3 className="text-sm font-bold text-muted-foreground">앱 정보</h3>
          </div>
          <Card className="flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 bg-background border-b border-border">
              <span className="text-sm">앱 이름</span>
              <span className="text-sm text-muted-foreground">띠링인캠퍼스</span>
            </div>
            <div className="flex items-center justify-between p-4 bg-background border-b border-border">
              <span className="text-sm">버전 정보</span>
              <span className="text-sm text-muted-foreground">1.0.0</span>
            </div>
            <div className="flex items-center justify-between p-4 bg-background">
              <span className="text-sm">오픈소스 라이선스</span>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </div>
          </Card>
        </section>

        {/* Logout */}
        <section>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-destructive/30 text-destructive text-sm font-medium hover:bg-destructive/5 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            로그아웃
          </button>
        </section>

      </div>
    </Layout>
  );
}
