import { ChevronDown } from "lucide-react";

const FaqItem = ({ question, answer }) => (
  <details className="group border-b border-gray-200 last:border-b-0">
    <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 py-3 text-left font-medium text-gray-900 [&::-webkit-details-marker]:hidden">
      {question}
      <ChevronDown
        className="h-5 w-5 flex-shrink-0 text-gray-500 transition-transform group-open:rotate-180"
        aria-hidden="true"
      />
    </summary>
    <p className="pb-4 text-sm leading-relaxed text-gray-600">{answer}</p>
  </details>
);

/** Visible FAQ list; `faqs` is an array of [question, answer] pairs. */
const FaqList = ({ faqs }) => (
  <div className="rounded-xl border border-gray-200 bg-white px-5 shadow-sm">
    {faqs.map(([q, a]) => (
      <FaqItem key={q} question={q} answer={a} />
    ))}
  </div>
);

export default FaqList;
