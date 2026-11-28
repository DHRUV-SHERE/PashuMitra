import FaqList from "./FaqList";
import { HOME_FAQS } from "../../seo/routes";

const HomeFaq = () => (
  <section aria-labelledby="home-faq-title" className="border-t border-gray-200 bg-gray-50 py-16 md:py-20">
    <div className="mx-auto max-w-3xl px-4 sm:px-6">
      <h2 id="home-faq-title" className="mb-6 text-3xl font-bold text-gray-900">
        Frequently asked questions
      </h2>
      <FaqList faqs={HOME_FAQS} />
    </div>
  </section>
);

export default HomeFaq;
