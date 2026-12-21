export function Brand() {
  return (
    <a className="brand" href={(process.env.NEXT_PUBLIC_BASE_PATH || "") + "/"}>
      <svg
        width="39"
        height="39"
        viewBox="0 0 40 40"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
      >
        {[0, 60, 120].map((a) => (
          <ellipse
            key={a}
            cx="20"
            cy="20"
            rx="10"
            ry="18"
            transform={"rotate(" + a + " 20 20)"}
          />
        ))}
        <circle cx="20" cy="20" r="3" fill="currentColor" />
      </svg>
      OncoLens <span>AI</span>
    </a>
  );
}
export const percent = (p: number) => (p * 100).toFixed(1) + "%";
