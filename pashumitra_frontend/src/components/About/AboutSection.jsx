import { LAST_UPDATED } from "../../seo/routes";

const lastUpdatedLabel = new Date(`${LAST_UPDATED}T00:00:00Z`).toLocaleDateString("en-IN", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export default function AboutSection() {
  return (
    <section aria-labelledby="who-title" className="border-t border-gray-200 bg-gray-50 py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <h2 id="who-title" className="mb-6 text-3xl font-bold text-gray-900">
            Who builds PashuMitra?
          </h2>
          <div className="space-y-4 leading-relaxed text-gray-700">
            <p>
              We are a team of engineering students committed to uplifting
              India&apos;s agricultural community through digital innovation. The
              platform grew out of a shared vision to give farmers direct access to
              expert advice, medicine and modern tools.
            </p>
            <p>
              Backed by research and local insight, this project aims to bring
              transparency, speed and control to the people who feed the nation,
              whether they need veterinary medicine or expert help.
            </p>
          </div>
          <p className="mt-6 text-sm text-gray-600">
            Last updated: <time dateTime={LAST_UPDATED}>{lastUpdatedLabel}</time>
          </p>
        </div>
      </div>
    </section>
  );
}
