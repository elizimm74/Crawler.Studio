// /signup
import AuthLayout from "@/components/design/AuthLayout";
import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";

export const metadata = { title: "Start free", description: "Create a free Crawler account: 1 test with 25 simulated customers, no card needed.", alternates: { canonical: "/signup" } };

export default function Page() {
  return (
    <AuthLayout title="Start free" description="Run your first simulation free. No card needed.">
      <Suspense>
        <AuthForm mode="signup" />
      </Suspense>
    </AuthLayout>
  );
}
