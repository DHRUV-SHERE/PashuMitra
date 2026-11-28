import { Outlet } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import Seo from "../../seo/Seo";
import Navbar from "../../components/Farmer/Farmer_Header";
import Footer from "../../components/Farmer/Farmer_Footer";
import PageTransitionLoader from "./PageTransitionLoader";

const FarmerLayout = () => {
  return (
    <MotionConfig reducedMotion="user">
      <Seo title="PashuMitra Farmer Portal" noindex />
      <div className="flex flex-col min-h-screen w-full">
        <Navbar />
        <main className="flex-grow w-full pb-16 xl:pb-0">
          <PageTransitionLoader>
            <Outlet />
          </PageTransitionLoader>
        </main>
        <Footer />
      </div>
    </MotionConfig>
  );
};
export default FarmerLayout;
