import { Suspense } from "react";
import { LoginForm } from "./login-form";
import { Card, CardContent } from "@/components/ui/card";

export default function DangNhapPage() {
  return (
    <Suspense
      fallback={
        <Card className="w-full max-w-md">
          <CardContent className="py-12 text-center text-sm text-muted-foreground">Đang tải…</CardContent>
        </Card>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
