import { AdminShell } from "@/components/admin/AdminShell";
import { LiveBusinessOsControlWorkspace } from "@/features/business-os-control/LiveBusinessOsControlWorkspace";

export default function BusinessOsControlPage() {
  return <AdminShell><LiveBusinessOsControlWorkspace /></AdminShell>;
}
