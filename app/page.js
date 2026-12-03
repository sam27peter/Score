export default function HomePage() {
  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col items-center justify-center px-6">
      <div className="max-w-md w-full text-center space-y-8">
        {/* Header / Brand */}
        <div className="space-y-3">
          <span className="inline-block px-3 py-1 text-xs font-semibold tracking-wider uppercase rounded-full bg-orange-500/10 text-orange-400 border border-orange-500/20">
            Local Club & Tournament Engine
          </span>
          <h1 className="text-5xl font-extrabold tracking-tight">
            Score<span className="text-orange-500">.</span>
          </h1>
          <p className="text-neutral-400 text-sm leading-relaxed">
            Host private table tennis tournaments up to 20 players, verify entries via OTP, and track live match scorecards.
          </p>
        </div>

        {/* Primary Action Placeholders */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            type="button"
            className="w-full sm:w-auto px-6 py-3 rounded-lg bg-orange-500 hover:bg-orange-600 text-neutral-950 font-semibold transition cursor-pointer"
          >
            Create Tournament
          </button>
          <button
            type="button"
            className="w-full sm:w-auto px-6 py-3 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-100 font-semibold border border-neutral-800 transition cursor-pointer"
          >
            Join Tournament
          </button>
        </div>
      </div>
    </main>
  );
}