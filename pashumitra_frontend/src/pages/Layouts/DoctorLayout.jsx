import { Outlet } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import Seo from "../../seo/Seo";
import PageTransitionLoader from "./PageTransitionLoader";
import Navbar from "../../components/Doctor/Doctor_Navbar";
import Footer from "../../components/Doctor/Doctor_Footer";

const DoctorLayout = () => {
  return (
    <MotionConfig reducedMotion="user">
      <Seo title="PashuMitra Doctor Portal" noindex />
      <div className="flex flex-col min-h-screen">
        <Navbar />
        <main className="flex-grow ">
          <PageTransitionLoader>
            <Outlet />
          </PageTransitionLoader>
        </main>
        <Footer />
      </div>
    </MotionConfig>
  );
};
export default DoctorLayout;
