import Navbar from "../components/Common/Navbar";
import Footer from "../components/Footer";
import ContactContent from "../components/Common/ContactContent";
import Seo from "../seo/Seo";
import { pageSeo } from "../seo/routes";

const ContactUs = () => (
  <>
    <Seo {...pageSeo("/contact")} />
    <Navbar />
    <main><ContactContent /></main>
    <Footer />
  </>
);

export default ContactUs;
