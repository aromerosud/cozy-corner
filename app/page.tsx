import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center">
          <p className="text-sm text-muted">Loading Cozy Corner...</p>
        </main>
      }
    >
      <HomeRedirect />
    </Suspense>
  );
}

async function HomeRedirect(): Promise<ReactNode> {
  const session = await auth();

  if (session?.user) {
    redirect("/dashboard");
  }

  redirect("/login");
}
