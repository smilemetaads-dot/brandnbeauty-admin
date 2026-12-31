import { AdminShell } from "@/components/admin/AdminShell";
import { LiveDeliveryMonitoringWorkspace } from "@/features/delivery-monitoring/LiveDeliveryMonitoringWorkspace";

export default function DeliveryMonitoringPage() {
  return <AdminShell><LiveDeliveryMonitoringWorkspace /></AdminShell>;
}
