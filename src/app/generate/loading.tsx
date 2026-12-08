export default function Loading() {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center p-6 bg-[#07080c] text-white">
      <div className="flex items-center gap-2">
        <div className="size-8 rounded-full border-4 border-white/10 border-t-violet-500 animate-spin" />
        <p className="text-sm font-medium text-white">Preparing your Wrapped...</p>
      </div>
    </div>
  );
}
