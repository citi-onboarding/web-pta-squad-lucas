export function PlaceholderPage({ title }: { title: string }) {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <div className="mt-6 rounded-xl border border-[#d6dce7] bg-white px-6 py-12 text-center">
        <p className="inline-block rounded-full border border-amber-500 bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-950">
          Em construção
        </p>
        <p className="mt-3 text-sm text-[#5a6580]">
          Esta tela ainda não faz parte da entrega atual.
        </p>
      </div>
    </main>
  );
}
