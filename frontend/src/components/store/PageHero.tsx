export function PageHero({ title, description }: { title: string; description?: string }) {
  return (
    <section className="border-b hairline">
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-12 md:px-8 md:pt-24 md:pb-16">
        <h1 className="animate-fade-up font-display text-5xl leading-[1.25] text-ink-100 md:text-7xl">{title}</h1>
        {description && (
          <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-400 md:text-lg">
            {description}
          </p>
        )}
      </div>
    </section>
  );
}
