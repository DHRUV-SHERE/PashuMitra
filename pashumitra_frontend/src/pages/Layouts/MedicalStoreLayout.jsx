import { Outlet } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import Seo from "../../seo/Seo";
import MedicalShell from "../../components/MedicalStore/Medical_Header";
import PageTransitionLoader from "./PageTransitionLoader";

const MedicalStoreLayout = () => {
  return (
    <MotionConfig reducedMotion="user">
      <Seo title="PashuMitra Medical Store Portal" noindex />
      <MedicalShell>
        <PageTransitionLoader>
          <Outlet />
        </PageTransitionLoader>
      </MedicalShell>
    </MotionConfig>
  );
};
export default MedicalStoreLayout;
