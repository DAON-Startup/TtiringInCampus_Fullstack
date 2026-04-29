import { useState, FormEvent } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/providers/auth-provider";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { Card } from "@/components/ui/card";

const API_BASE = import.meta.env.VITE_API_URL ?? "";

export default function Profile() {
  const { user, token, updateUser } = useAuth();
  const [, setLocation] = useLocation();

  const [form, setForm] = useState({
    name: user?.name ?? "",
    department: user?.department ?? "",
    studentId: user?.studentId ?? "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    if (form.password && form.password !== form.confirmPassword) {
      setError("비밀번호가 일치하지 않습니다.");
      return;
    }
    if (form.password && form.password.length < 6) {
      setError("비밀번호는 6자 이상이어야 합니다.");
      return;
    }

    setLoading(true);
    try {
      const body: Record<string, string> = {
        name: form.name,
        department: form.department,
        studentId: form.studentId,
      };
      if (form.password) body.password = form.password;

      const res = await fetch(`${API_BASE}/api/auth/me`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "수정 실패");

      updateUser(data);
      setForm((f) => ({ ...f, password: "", confirmPassword: "" }));
      setSuccess(true);
      setTimeout(() => setLocation("/settings"), 1200);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title="내 정보 수정" showBack>
      <div className="p-4 flex flex-col gap-6">
        <Card className="p-4 bg-background">
          <p className="text-xs text-muted-foreground mb-3 font-medium">계정 정보</p>
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">이메일 (변경 불가)</Label>
            <Input value={user?.email ?? ""} disabled className="bg-muted text-muted-foreground" />
          </div>
        </Card>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Card className="p-4 bg-background flex flex-col gap-4">
            <p className="text-xs text-muted-foreground font-medium">기본 정보</p>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name">이름</Label>
              <Input id="name" placeholder="이름 입력" value={form.name} onChange={set("name")} required />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="department">학과</Label>
              <Input id="department" placeholder="학과 입력" value={form.department} onChange={set("department")} required />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="studentId">학번</Label>
              <Input id="studentId" placeholder="학번 입력" value={form.studentId} onChange={set("studentId")} required />
            </div>
          </Card>

          <Card className="p-4 bg-background flex flex-col gap-4">
            <p className="text-xs text-muted-foreground font-medium">비밀번호 변경 (선택)</p>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password">새 비밀번호</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="변경할 비밀번호 입력 (6자 이상)"
                  value={form.password}
                  onChange={set("password")}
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
              <Label htmlFor="confirmPassword">새 비밀번호 확인</Label>
              <Input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                placeholder="비밀번호 재입력"
                value={form.confirmPassword}
                onChange={set("confirmPassword")}
              />
            </div>
          </Card>

          {error && (
            <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2">{error}</p>
          )}

          {success && (
            <div className="flex items-center gap-2 text-sm text-green-600 bg-green-50 dark:bg-green-950/30 dark:text-green-400 rounded-lg px-3 py-2">
              <CheckCircle2 className="w-4 h-4" />
              정보가 성공적으로 수정되었습니다.
            </div>
          )}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "저장 중..." : "저장하기"}
          </Button>
        </form>
      </div>
    </Layout>
  );
}
