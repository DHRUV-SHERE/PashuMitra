import { Truck } from "lucide-react";
import { PageHeader, Panel, EmptyState } from "../../components/MedicalStore/StoreUI";

export default function TransportAcknowledgement() {
  return (
    <>
      <PageHeader
        title="Transport"
        description="Schedule and track deliveries of medical supplies."
      />
      <Panel>
        <EmptyState
          icon={Truck}
          title="Transport management is coming soon"
          description="Scheduling and tracking deliveries between verified stores is under development and will appear here in a future update."
        />
      </Panel>
    </>
  );
}
