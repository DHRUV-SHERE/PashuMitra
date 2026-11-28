import { BadgeCheck } from "lucide-react";
import { PageHeader, StatusBadge } from "../../Dashboard";

const ProfileHeader = ({ verificationData }) => {
  const isVerified = verificationData?.verificationStatus === "approved";

  return (
    <PageHeader
      title="Profile"
      description="View and update your profile information."
      actions={
        isVerified ? (
          <StatusBadge tone="green">
            <BadgeCheck className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
            Verified
          </StatusBadge>
        ) : null
      }
    />
  );
};

export default ProfileHeader;
