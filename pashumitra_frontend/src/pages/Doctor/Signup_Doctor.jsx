import { useState } from "react";
import PasswordInput from "../../components/Common/PasswordInput";
import { validators, SPECIALIZATIONS } from "../../components/Common/formRules";
import { API_BASE_URL, apiFetch } from "../../config/api";
import {
  Field,
  SelectField,
  FormSection,
  Alert,
  PrimaryButton,
  AuthShell,
  BackLink,
} from "../../components/Common/FormKit";
import Seo from "../../seo/Seo";
import { pageSeo } from "../../seo/routes";

const SignupPage = () => {
  const [formData, setFormData] = useState({
    fullName: "",
    specialization: "",
    hospitalname: "",
    experience: "",
    state: "",
    city: "",
    email: "",
    password: "",
    phone: "",
  });
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    if (formData.password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }
    setLoading(true);

    const payload = { ...formData, role: "Doctor" };

    try {
      const res = await apiFetch(`${API_BASE_URL}/api/users/signup/doctor`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok) {
        alert("Account created successfully! Redirecting to login...");
        window.location.href = "/login";
      } else {
        setMessage(data.message || "Something went wrong");
      }
    } catch (err) {
      console.error("Signup error:", err);
      setMessage("Server error");
    } finally {
      setLoading(false);
    }
  };

  const f = (name) => ({ name, value: formData[name], onChange: handleChange });

  return (
    <AuthShell wide>
      <Seo {...pageSeo("/signup/doctor")} />
      <BackLink />
      <div className="mb-6 mt-2">
        <h1 className="text-2xl font-semibold text-gray-900">Create your doctor account</h1>
        <p className="mt-1 text-sm text-gray-600">Offer consultations to farmers and contribute to livestock health.</p>
      </div>

      <Alert message={message} />

      <form onSubmit={handleSubmit} className="space-y-8">
        <FormSection title="Account">
          <Field label="Full name" {...f("fullName")} required autoComplete="name" />
          <Field label="Phone number" {...f("phone")} type="tel" required autoComplete="tel" inputMode="tel" validate={validators.phone} />
          <Field label="Email" {...f("email")} type="email" required autoComplete="email" validate={validators.email} />
          <PasswordInput label="Password" {...f("password")} required minLength={8} autoComplete="new-password" validate={validators.password} hint="At least 8 characters" showStrength />
          <PasswordInput
            label="Confirm password"
            name="confirmPassword"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            autoComplete="new-password"
            validate={(v) => (v && v !== formData.password ? "Passwords do not match" : "")}
          />
        </FormSection>

        <FormSection title="Professional details">
          <SelectField label="Specialization" {...f("specialization")} options={SPECIALIZATIONS} placeholder="Select specialization" />
          <Field label="Hospital / clinic name" {...f("hospitalname")} />
          <Field label="Experience (years)" {...f("experience")} type="number" inputMode="numeric" />
        </FormSection>

        <FormSection title="Location">
          <Field label="City / District" {...f("city")} />
          <Field label="State" {...f("state")} />
        </FormSection>

        <div>
          <PrimaryButton type="submit" loading={loading} loadingText="Creating account...">
            Create Account
          </PrimaryButton>
          <p className="mt-4 text-center text-sm text-gray-600">
            Already have an account?{" "}
            <a href="/login" className="inline-block py-2 font-medium text-blue-600 hover:underline">
              Log in
            </a>
          </p>
        </div>
      </form>
    </AuthShell>
  );
};

export default SignupPage;
