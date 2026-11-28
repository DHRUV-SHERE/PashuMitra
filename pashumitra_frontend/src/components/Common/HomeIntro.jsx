import { HOME_INTRO } from "../../seo/routes";

const HomeIntro = () => (
  <section aria-labelledby="what-title" className="bg-white py-16 md:py-20">
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
        <div>
          <h2 id="what-title" className="text-3xl font-bold text-gray-900">
            {HOME_INTRO.heading}
          </h2>
          {HOME_INTRO.paragraphs.map((p) => (
            <p key={p} className="mt-3 leading-relaxed text-gray-600">
              {p}
            </p>
          ))}
        </div>
        <dl className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          {HOME_INTRO.facts.map(([term, detail]) => (
            <div
              key={term}
              className="grid gap-1 border-b border-gray-200 py-3 first:pt-0 last:border-b-0 last:pb-0 sm:grid-cols-[9rem_1fr] sm:gap-4"
            >
              <dt className="text-sm font-semibold text-gray-900">{term}</dt>
              <dd className="text-sm leading-relaxed text-gray-600">{detail}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  </section>
);

export default HomeIntro;
