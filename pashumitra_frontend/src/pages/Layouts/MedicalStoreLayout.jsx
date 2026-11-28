import { Outlet } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import Seo from "../../seo/Seo";
import Navbar from "../../components/MedicalStore/Medical_Header";
import Footer from "../../components/MedicalStore/Medical_footer";
import PageTransitionLoader from "./PageTransitionLoader";

const MedicalStoreLayout = () => {
  return (
    <MotionConfig reducedMotion="user">
      <Seo title="PashuMitra Medical Store Portal" noindex />
      <div className="flex flex-col min-h-screen">
        <Navbar />
        <main className="flex-grow">
          <PageTransitionLoader>
            <Outlet />
          </PageTransitionLoader>
        </main>
        <Footer />
      </div>
    </MotionConfig>
  );
};
export default MedicalStoreLayout;
