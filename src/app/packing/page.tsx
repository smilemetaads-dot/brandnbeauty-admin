import { AdminShell } from "@/components/admin/AdminShell";
import { LivePackingDeskWorkspace } from "@/features/packing/LivePackingDeskWorkspace";

export default function PackingPage() {
  return <AdminShell><LivePackingDeskWorkspace /></AdminShell>;
}
