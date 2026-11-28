import { Outlet } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import Seo from "../../seo/Seo";
import FarmerShell from "../../components/Farmer/Farmer_Header";
import PageTransitionLoader from "./PageTransitionLoader";

const FarmerLayout = () => {
  return (
    <MotionConfig reducedMotion="user">
      <Seo title="PashuMitra Farmer Portal" noindex />
      <FarmerShell>
        <PageTransitionLoader>
          <Outlet />
        </PageTransitionLoader>
      </FarmerShell>
    </MotionConfig>
  );
};
export default FarmerLayout;
