import { useState, FormEvent } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, ArrowLeft, GraduationCap } from "lucide-react";
import { Link } from "wouter";

export default function Signup() {
  const { signup } = useAuth();
  const [, setLocation] = useLocation();

  const [form, setForm] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    name: "",
    department: "",
    studentId: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (form.password !== form.confirmPassword) {
      setError("비밀번호가 일치하지 않습니다.");
      return;
    }
    if (form.password.length < 6) {
      setError("비밀번호는 6자 이상이어야 합니다.");
      return;
    }

    setLoading(true);
    try {
      await signup({
        email: form.email,
        password: form.password,
        name: form.name,
        department: form.department,
        studentId: form.studentId,
      });
      setLocation("/");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "회원가입에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md min-h-[100dvh] bg-background flex flex-col">
      <div className="px-4 pt-safe flex items-center h-14 border-b border-border">
        <Link href="/login">
          <button className="p-2 -ml-2 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-5 h-5" />
          </button>
        </Link>
        <div className="flex items-center gap-2 mx-auto pr-7">
          <GraduationCap className="w-5 h-5 text-primary" />
          <span className="font-bold text-base">회원가입</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="email">이메일 (아이디)</Label>
            <Input
              id="email"
              type="email"
              placeholder="이메일 주소 입력"
              value={form.email}
              onChange={set("email")}
              required
              autoComplete="email"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="password">비밀번호</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="6자 이상 입력"
                value={form.password}
                onChange={set("password")}
                required
                className="pr-10"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="confirmPassword">비밀번호 확인</Label>
            <Input
              id="confirmPassword"
              type={showPassword ? "text" : "password"}
              placeholder="비밀번호 재입력"
              value={form.confirmPassword}
              onChange={set("confirmPassword")}
              required
            />
          </div>

          <div className="h-px bg-border my-1" />

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name">이름</Label>
            <Input
              id="name"
              type="text"
              placeholder="실명 입력"
              value={form.name}
              onChange={set("name")}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="department">학과</Label>
            <Input
              id="department"
              type="text"
              placeholder="예: 컴퓨터공학부"
              value={form.department}
              onChange={set("department")}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="studentId">학번</Label>
            <Input
              id="studentId"
              type="text"
              placeholder="예: 202012345"
              value={form.studentId}
              onChange={set("studentId")}
              required
            />
          </div>

          {error && (
            <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2">{error}</p>
          )}

          <Button type="submit" className="w-full mt-2" disabled={loading}>
            {loading ? "가입 중..." : "회원가입 완료"}
          </Button>
        </form>

        <div className="text-center mt-6 mb-4">
          <span className="text-sm text-muted-foreground">이미 계정이 있으신가요? </span>
          <Link href="/login">
            <span className="text-sm text-primary font-medium hover:underline cursor-pointer">로그인</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
