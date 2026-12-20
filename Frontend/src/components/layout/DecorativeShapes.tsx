export function DecorativeShapes({
  variant = "default",
}: {
  variant?: "default" | "workspace" | "past-briefs";
}) {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden z-0"
      aria-hidden="true"
    >
      {/* Soft top-right pale grey-lavender wash */}
      <div
        className="absolute -top-24 right-[8%] h-[340px] w-[300px] rounded-full blur-[1px]"
        style={{ background: "var(--blob-grey)", opacity: 0.72 }}
      />

      {/* Sculpted lavender ribbon wave top-right */}
      <svg
        viewBox="0 0 480 340"
        fill="none"
        className="absolute -top-8 -right-12 w-[260px] sm:w-[440px] lg:w-[500px] h-auto"
        style={{ opacity: variant === "workspace" ? 0.85 : 0.8 }}
      >
        <path
          d="M270 -20C215 65 205 165 268 232C312 278 395 258 455 180L510 -30H270Z"
          fill="var(--blob-lavender)"
        />
        <path
          d="M360 110C305 148 278 212 315 262C350 308 428 292 495 232V82C448 76 398 85 360 110Z"
          fill="var(--blob-grey)"
          fillOpacity="0.65"
        />
        {variant !== "past-briefs" && (
          <path
            d="M412 185C372 225 360 280 385 325H510V155C472 150 438 160 412 185Z"
            fill="var(--blob-navy)"
            className="hidden sm:block"
          />
        )}
      </svg>

      {variant === "past-briefs" && (
        <>
          <div
            className="absolute -bottom-24 -left-24 h-[230px] w-[260px] rounded-full"
            style={{ background: "var(--blob-lavender)", opacity: 0.8 }}
          />
          <div
            className="absolute -bottom-20 -right-16 h-[190px] w-[240px] rounded-full"
            style={{ background: "var(--blob-grey)", opacity: 0.65 }}
          />
        </>
      )}
    </div>
  );
}
