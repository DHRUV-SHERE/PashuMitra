import { GraduationCap } from "lucide-react";

const team = [
  { name: "Dhruv Shere", role: "Project Lead", email: "sheredhruv@gmail.com" },
  { name: "Jeet Jani", role: "Project Co-Lead", email: "janijeet50@gmail.com" },
  { name: "Herin Patel", role: "Project Co-Lead", email: "herin7151@gmail.com" },
];

export const ProjectInfo = () => (
  <section aria-labelledby="project-title" className="bg-white py-16 md:py-20">
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm md:p-8">
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <GraduationCap size={22} aria-hidden="true" />
          </span>
          <div>
            <h2 id="project-title" className="text-2xl font-semibold text-gray-900">
              An academic project with a real purpose
            </h2>
            <p className="mt-2 max-w-3xl leading-relaxed text-gray-600">
              PashuMitra is a semester project by students of U.V. Patel College of
              Engineering (7th semester, 2024-25), built to bridge the digital divide in
              rural veterinary healthcare.
            </p>
          </div>
        </div>
        <ul className="mt-6 grid grid-cols-1 gap-4 border-t border-gray-200 pt-6 sm:grid-cols-3">
          {team.map((m) => (
            <li key={m.email} className="text-sm">
              <p className="font-semibold text-gray-900">{m.name}</p>
              <p className="text-gray-600">{m.role}</p>
              <a href={`mailto:${m.email}`} className="break-all text-blue-600 hover:underline">
                {m.email}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  </section>
);

export default ProjectInfo;
