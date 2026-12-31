import { AdminShell } from "@/components/admin/AdminShell";
import { LiveDispatchControlWorkspace } from "@/features/dispatch-control/LiveDispatchControlWorkspace";

export default function DispatchControlPage() {
  return <AdminShell><LiveDispatchControlWorkspace /></AdminShell>;
}
