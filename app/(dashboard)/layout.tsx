import { Sidebar } from "@/components/sidebar";
import { env } from "@/lib/env";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar mode={env.MODE} />
      <main className="flex-1 overflow-x-hidden">
        <div className="mx-auto max-w-[1500px] px-6 py-6">{children}</div>
      </main>
    </div>
  );
}
