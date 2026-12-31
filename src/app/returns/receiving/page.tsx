import { AdminShell } from "@/components/admin/AdminShell";
import { LiveReturnReceivingWorkspace } from "@/features/return-receiving/LiveReturnReceivingWorkspace";

export default function ReturnReceivingPage() {
  return <AdminShell><LiveReturnReceivingWorkspace /></AdminShell>;
}
