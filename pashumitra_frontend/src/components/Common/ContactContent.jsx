import { useState } from "react";
import { validators } from "./formRules";
import { Phone, Mail, MapPin, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import axios from "axios";
import { API_BASE_URL } from "../../config/api";
import { Field, PrimaryButton } from "./FormKit";
import FaqList from "./FaqList";
import { CONTACT_FAQS } from "../../seo/routes";
import { PageHeader } from "../Dashboard";

const ContactCard = ({ icon, title, children }) => {
  const Icon = icon;
  return (
  <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
    <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
      <Icon size={22} aria-hidden="true" />
    </span>
    <h2 className="mb-2 font-semibold text-gray-900">{title}</h2>
    <div className="space-y-1 text-sm text-gray-700">{children}</div>
  </div>
  );
};

const phones = ["+91-9316846548", "+91-7043569445", "+91-9023897448"];

const ContactContent = ({ embedded = false }) => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.subject.trim() ||
      !form.message.trim()
    ) {
      toast.error("Please fill in all fields.");
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/api/query`, form);

      if (res.data.success) {
        setSubmitted(true);
        setForm({ name: "", email: "", phone: "", subject: "", message: "" });
      } else {
        toast.error(res.data.msg || "Something went wrong.");
      }
    } catch {
      toast.error("Server error. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={embedded ? "" : "bg-gray-50"}>
      {embedded ? (
        <PageHeader
          title="Contact us"
          description="Reach the PashuMitra team by phone, email or the message form. We reply within 24 hours."
        />
      ) : (
      <section className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">Contact us</h1>
          <p className="mt-3 max-w-2xl text-lg text-gray-600">
            Contact the PashuMitra team by email, phone or the message form below.
            Questions about veterinary care, medicine access or the platform are
            welcome, and we reply within 24 hours.
          </p>
        </div>
      </section>
      )}

      <div className={embedded ? "space-y-6" : "mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6"}>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <ContactCard icon={Phone} title="Phone support">
            {phones.map((p) => (
              <p key={p}>
                <a href={`tel:${p.replace(/-/g, "")}`} className="inline-block py-1 hover:text-blue-600">
                  {p}
                </a>
              </p>
            ))}
            <p className="text-gray-600">Available 24/7 for emergency support</p>
          </ContactCard>
          <ContactCard icon={Mail} title="Email support">
            <p>
              <a href="mailto:info.hexcodebreaker@gmail.com" className="inline-block break-all py-1 hover:text-blue-600">
                info.hexcodebreaker@gmail.com
              </a>
            </p>
            <p className="text-gray-600">We reply within 24 hours</p>
          </ContactCard>
          <ContactCard icon={MapPin} title="Our location">
            <p>U.V. Patel College of Engineering</p>
            <p>Ganpat University, Mehsana, Gujarat</p>
          </ContactCard>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-2">
          <section aria-labelledby="msg-title" className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 id="msg-title" className="mb-5 text-2xl font-semibold text-gray-900">
              Send a message
            </h2>

            {!submitted ? (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <Field label="Name" name="name" value={form.name} onChange={handleChange} required autoComplete="name" />
                <Field label="Email" name="email" type="email" value={form.email} onChange={handleChange} required autoComplete="email" validate={validators.email} />
                <Field label="Phone" name="phone" type="tel" value={form.phone} onChange={handleChange} required autoComplete="tel" validate={validators.phone} placeholder="+91 9876543210" />
                <Field label="Subject" name="subject" value={form.subject} onChange={handleChange} required placeholder="I need help with..." />
                <div>
                  <label htmlFor="contact-message" className="mb-1 block text-sm font-medium text-gray-700">
                    Message <span className="text-red-600" aria-hidden="true">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    value={form.message}
                    onChange={handleChange}
                    required
                    rows={5}
                    placeholder="Write your message here..."
                    className="w-full resize-y rounded-lg border border-gray-300 bg-white px-3 py-2 text-base text-gray-900 placeholder-gray-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600 sm:text-sm"
                  />
                </div>
                <PrimaryButton type="submit" loading={loading} loadingText="Sending...">
                  Send Message
                </PrimaryButton>
              </form>
            ) : (
              <div role="status" className="flex flex-col items-center py-10 text-center">
                <CheckCircle2 className="mb-3 text-green-600" size={44} aria-hidden="true" />
                <h3 className="text-lg font-semibold text-gray-900">Thank you</h3>
                <p className="mt-2 text-gray-600">
                  Your message has been sent. We will get back to you soon.
                </p>
              </div>
            )}
          </section>

          <div className="h-[360px] w-full overflow-hidden rounded-xl border border-gray-200 lg:h-full lg:min-h-[480px]">
            <iframe
              title="Our location on Google Maps"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3658.115154878245!2d72.4562824110149!3d23.52836029717575!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x395c476dcc7fad61%3A0x1cf6e21d7ca9091d!2sU.%20V.%20Patel%20College%20of%20Engineering%20(Main%20Building)!5e0!3m2!1sen!2sin!4v1754399770274!5m2!1sen!2sin"
              className="h-full w-full border-0"
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>

        <section aria-labelledby="faq-title">
          <h2 id="faq-title" className="mb-4 text-2xl font-semibold text-gray-900">
            Frequently asked questions
          </h2>
          <FaqList faqs={CONTACT_FAQS} />
        </section>
      </div>
    </div>
  );
};

export default ContactContent;
