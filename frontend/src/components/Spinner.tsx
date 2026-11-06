/** Loading spinner. Decorative unless given a label. */
export function Spinner({
  size = 16,
  label,
}: {
  size?: 16 | 24 | 32;
  label?: string;
}) {
  return (
    <span
      aria-hidden={label ? undefined : true}
      aria-label={label}
      className="animate-tm-spin inline-block flex-none rounded-full border-current border-r-transparent"
      role={label ? "status" : undefined}
      style={{ width: size, height: size, borderWidth: size >= 32 ? 3 : 2 }}
    />
  );
}
