import { AdminShell } from "@/components/admin/AdminShell";
import { LiveOwnerCommandCenterWorkspace } from "@/features/owner-command-center/LiveOwnerCommandCenterWorkspace";

export default function OwnerCommandCenterPage() {
  return <AdminShell><LiveOwnerCommandCenterWorkspace /></AdminShell>;
}
