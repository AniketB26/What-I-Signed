export default function VaultBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 bg-paper-100">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#faf7f0,transparent_75%)]" />
      <div className="grain absolute inset-0" />
    </div>
  );
}
