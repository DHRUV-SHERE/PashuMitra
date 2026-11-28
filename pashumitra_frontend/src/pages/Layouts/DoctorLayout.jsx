import { Outlet } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import Seo from "../../seo/Seo";
import PageTransitionLoader from "./PageTransitionLoader";
import DoctorShell from "../../components/Doctor/Doctor_Navbar";

const DoctorLayout = () => {
  return (
    <MotionConfig reducedMotion="user">
      <Seo title="PashuMitra Doctor Portal" noindex />
      <DoctorShell>
        <PageTransitionLoader>
          <Outlet />
        </PageTransitionLoader>
      </DoctorShell>
    </MotionConfig>
  );
};
export default DoctorLayout;
