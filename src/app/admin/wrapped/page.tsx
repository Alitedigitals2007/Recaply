import AdminLayout from "../layout";

export default function WrappedAdminPage() {
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Wrapped Reports</h1>
          <p className="text-white/60">Inspect all generated wrapped reports.</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <p className="text-sm text-white/60">Coming soon: full wrapped inspection with analysis data.</p>
        </div>
      </div>
    </AdminLayout>
  );
}
