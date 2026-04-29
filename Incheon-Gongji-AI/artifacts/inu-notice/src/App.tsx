import { Switch, Route, Router as WouterRouter, useLocation, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/providers/theme-provider";
import { AuthProvider, useAuth } from "@/providers/auth-provider";
import NotFound from "@/pages/not-found";

import Home from "@/pages/home";
import Notices from "@/pages/notices";
import NoticeDetail from "@/pages/notice-detail";
import Chat from "@/pages/chat";
import Todos from "@/pages/todos";
import Settings from "@/pages/settings";
import Bookmarks from "@/pages/bookmarks";
import Triggers from "@/pages/triggers";
import My from "@/pages/my";
import Recent from "@/pages/recent";
import Login from "@/pages/login";
import Signup from "@/pages/signup";
import Profile from "@/pages/profile";

const queryClient = new QueryClient();

const PUBLIC_PATHS = ["/login", "/signup"];

function AppRouter() {
  const { user, isLoading } = useAuth();
  const [location] = useLocation();

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-md h-[100dvh] bg-background flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  const isPublic = PUBLIC_PATHS.some((p) => location.startsWith(p));

  if (!user && !isPublic) {
    return <Redirect to="/login" />;
  }

  if (user && isPublic) {
    return <Redirect to="/" />;
  }

  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/signup" component={Signup} />
      <Route path="/" component={Home} />
      <Route path="/notices" component={Notices} />
      <Route path="/notices/:id" component={NoticeDetail} />
      <Route path="/chat" component={Chat} />
      <Route path="/todos" component={Todos} />
      <Route path="/settings" component={Settings} />
      <Route path="/settings/profile" component={Profile} />
      <Route path="/bookmarks" component={Bookmarks} />
      <Route path="/triggers" component={Triggers} />
      <Route path="/my" component={My} />
      <Route path="/recent" component={Recent} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AuthProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <div className="flex justify-center bg-muted/30 min-h-screen">
                <AppRouter />
              </div>
            </WouterRouter>
            <Toaster />
          </AuthProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
