const STEPS = [
  {
    num: "01",
    title: "Your pricelist",
    body: "Upload your Excel or Google Sheet. Only parts you have in stock are used.",
  },
  {
    num: "02",
    title: "Compatibility check",
    body: "Socket, RAM type, PSU wattage and case fit are verified, so an incompatible build never reaches the buyer.",
  },
  {
    num: "03",
    title: "Three clear choices",
    body: "Strict Budget, Balanced and Best Value. The same budget always returns the same three builds.",
  },
] as const;

export function EngineHow() {
  return (
    <section
      aria-labelledby="how-heading"
      className="bg-background text-foreground"
    >
      <div className="mx-auto max-w-5xl space-y-10 px-5 py-16 sm:px-6 sm:py-22">
        <div className="max-w-2xl space-y-3">
          <h2
            id="how-heading"
            className="font-heading text-3xl font-semibold tracking-[-0.03em] leading-[1.08] text-foreground sm:text-4xl"
          >
            A rules engine, not a chatbot.
          </h2>
          <p className="text-sm leading-[1.65] text-muted-foreground sm:text-base">
            SpecEngine follows fixed hardware rules and your real stock. It does
            not guess, and it never suggests a part you cannot sell.
          </p>
        </div>

        <ol className="grid gap-0 border-t-2 border-foreground md:grid-cols-3 md:divide-x md:divide-border">
          {STEPS.map((step) => (
            <li
              key={step.num}
              className="space-y-2 border-b border-border py-5 md:border-b-0 md:px-6 md:first:pl-0 md:last:pr-0"
            >
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {step.num}
              </span>
              <h3 className="font-heading text-lg font-semibold tracking-[-0.02em] text-foreground">
                {step.title}
              </h3>
              <p className="text-sm leading-[1.6] text-muted-foreground">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
