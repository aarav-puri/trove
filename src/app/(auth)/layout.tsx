import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { MeshGradient } from "@/components/marketing/mesh-gradient";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-svh flex-col overflow-hidden">
      <MeshGradient className="opacity-60 dark:opacity-25" />
      <header className="relative z-10 flex h-16 items-center px-6">
        <Link href="/" className="rounded-md focus-visible:outline-2 focus-visible:outline-ring">
          <Logo />
        </Link>
      </header>
      <main className="relative z-10 flex flex-1 items-start justify-center px-4 pb-16 pt-[8vh]">{children}</main>
    </div>
  );
}
