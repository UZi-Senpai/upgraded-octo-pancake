const PALETTE = ["#f2a516", "#2f7d55", "#2563a8", "#b23a2a", "#7c4dbd", "#0f766e"];

export default function Avatar({ name, url, size = 40, hex = false }: { name: string; url?: string; size?: number; hex?: boolean }) {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const color = PALETTE[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];
  const shape = hex ? "hex" : "rounded-full";

  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={name} width={size} height={size} className={`${shape} shrink-0 object-cover`} style={{ width: size, height: size }} />;
  }
  return (
    <div
      className={`${shape} flex shrink-0 items-center justify-center font-display font-bold text-white`}
      style={{ width: size, height: size, background: color, fontSize: size * 0.38 }}
      aria-hidden
    >
      {initials}
    </div>
  );
}
