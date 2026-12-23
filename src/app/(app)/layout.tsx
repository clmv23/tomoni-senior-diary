import { NotebookNav } from "@/components/notebook-nav";
import { requireUser } from "@/lib/user";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser();

  return (
    <div className="mx-auto max-w-6xl md:grid md:grid-cols-[9.25rem_minmax(0,1fr)] md:px-5 md:pt-7 md:pb-10">
      <NotebookNav />
      <div className="notebook-sheet min-h-dvh px-4.5 pt-3 pb-24 md:min-h-[45rem] md:px-10 md:pt-6 md:pb-12">
        <header className="mb-6">
          <p className="py-1.5 font-heading text-2xl font-bold">Tomoni</p>
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
