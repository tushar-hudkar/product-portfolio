/**
 * A section's opening: the small handwritten green tag (what kind of work this is), then a clear heading.
 * Used on the homepage and the Work page so both name their sections the same way.
 */
export function SectionIntro({ id, tag, title, as: Tag = "h2" }: { id: string; tag: string; title: string; as?: "h1" | "h2" }) {
  return (
    <div>
      <p className="font-hand text-2xl text-brand">{tag}</p>
      <Tag id={id} className="mt-1 max-w-3xl font-serif text-[1.625rem] leading-tight tracking-tight sm:text-[2rem]">
        {title}
      </Tag>
    </div>
  );
}
