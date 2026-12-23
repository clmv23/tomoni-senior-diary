export function AuthPage({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-dvh md:grid md:place-items-center md:p-8">
      <div className="notebook-sheet min-h-dvh w-full px-5 py-8 md:min-h-0 md:max-w-lg md:p-12">
        <p className="mb-10 font-heading text-2xl font-bold">Tomoni</p>
        <h1 className="text-4xl">{title}</h1>
        <p className="mt-2 mb-7 text-muted-foreground">{description}</p>
        {children}
      </div>
    </main>
  );
}
