// /signin
import AuthLayout from "@/components/design/AuthLayout";
import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";

export const metadata = { title: "Sign in", description: "Sign in to Crawler to run AI customer simulations and see your reports.", robots: { index: false } };

export default function Page() {
  return (
    <AuthLayout title="Welcome back" description="Sign in to run tests and see your reports.">
      <Suspense>
        <AuthForm mode="signin" />
      </Suspense>
    </AuthLayout>
  );
}
