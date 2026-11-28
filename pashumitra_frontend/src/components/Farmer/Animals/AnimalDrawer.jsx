import { useCallback, useEffect, useState } from "react";
import { X, Pencil, Trash2, Plus, Syringe, HeartPulse, ClipboardList, Stethoscope, AlertTriangle } from "lucide-react";
import toast from "react-hot-toast";
import { api } from "../../../config/api";
import { Panel, StatusBadge, EmptyState, Skeleton } from "../../Dashboard";
import { ConfirmDialog, Field } from "./Modal";
import AnimalFormModal from "./AnimalFormModal";
import {
  RECORD_TYPES, RECORD_TONE, STATUS_TONE, VACCINE_SUGGESTIONS, LIMITS,
  animalAgeText, fmtDate, toInputDate, todayISO, daysUntil, dueLabel, errMsg,
  inputCls, btnPrimary, btnSecondary,
} from "./animalUtils";

const TABS = [
  { key: "overview", label: "Overview", icon: ClipboardList },
  { key: "vaccinations", label: "Vaccinations", icon: Syringe },
  { key: "health", label: "Health history", icon: HeartPulse },
];

function VaccinationForm({ animalId, existing, onDone, onCancel }) {
  const [f, setF] = useState({
    vaccine: existing?.vaccine || "",
    dateGiven: toInputDate(existing?.dateGiven) || todayISO(),
    nextDueDate: toInputDate(existing?.nextDueDate),
    givenBy: existing?.givenBy || "",
    notes: existing?.notes || "",
  });
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!f.vaccine.trim()) return toast.error("Please enter the vaccine name.");
    if (!f.dateGiven) return toast.error("Please choose the date it was given.");
    if (f.nextDueDate && f.nextDueDate < f.dateGiven) return toast.error("Next due date cannot be before the date given.");
    const body = {
      vaccine: f.vaccine.trim(),
      dateGiven: f.dateGiven,
      nextDueDate: f.nextDueDate || null,
      givenBy: f.givenBy.trim(),
      notes: f.notes.trim(),
    };
    setSaving(true);
    try {
      const url = `/api/animals/${animalId}/vaccinations`;
      const res = existing ? await api.put(`${url}/${existing._id}`, body) : await api.post(url, body);
      toast.success(existing ? "Vaccination updated." : "Vaccination added.");
      onDone(res.data);
    } catch (err) {
      toast.error(errMsg(err, "Could not save the vaccination."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-4" aria-label={existing ? "Edit vaccination" : "Add vaccination"}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="vx-name" label="Vaccine" required>
          <input id="vx-name" list="vx-suggestions" value={f.vaccine} maxLength={LIMITS.vaccine} onChange={set("vaccine")} placeholder="e.g. FMD" className={inputCls} autoComplete="off" />
          <datalist id="vx-suggestions">{VACCINE_SUGGESTIONS.map((v) => <option key={v} value={v} />)}</datalist>
        </Field>
        <Field id="vx-by" label="Given by" hint="Optional. Doctor or vaccinator.">
          <input id="vx-by" value={f.givenBy} maxLength={LIMITS.givenBy} onChange={set("givenBy")} className={inputCls} />
        </Field>
        <Field id="vx-date" label="Date given" required>
          <input id="vx-date" type="date" max={todayISO()} value={f.dateGiven} onChange={set("dateGiven")} className={inputCls} />
        </Field>
        <Field id="vx-next" label="Next due date" hint="Optional. We will remind you.">
          <input id="vx-next" type="date" min={f.dateGiven || undefined} value={f.nextDueDate} onChange={set("nextDueDate")} className={inputCls} />
        </Field>
      </div>
      <Field id="vx-notes" label="Notes">
        <textarea id="vx-notes" rows={2} maxLength={LIMITS.vaxNotes} value={f.notes} onChange={set("notes")} className={inputCls} />
      </Field>
      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
        <button type="button" onClick={onCancel} className={btnSecondary}>Cancel</button>
        <button type="submit" disabled={saving} className={btnPrimary}>{saving ? "Saving..." : existing ? "Save vaccination" : "Add vaccination"}</button>
      </div>
    </form>
  );
}

function HealthForm({ animalId, onDone, onCancel }) {
  const [f, setF] = useState({ date: todayISO(), type: "Checkup", title: "", notes: "" });
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!f.title.trim()) return toast.error("Please write a short title.");
    if (!f.date) return toast.error("Please choose a date.");
    setSaving(true);
    try {
      const res = await api.post(`/api/animals/${animalId}/health-records`, {
        date: f.date, type: f.type, title: f.title.trim(), notes: f.notes.trim(),
      });
      toast.success("Record added.");
      onDone(res.data);
    } catch (err) {
      toast.error(errMsg(err, "Could not save the record."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-4" aria-label="Add health record">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="hr-date" label="Date" required>
          <input id="hr-date" type="date" max={todayISO()} value={f.date} onChange={set("date")} className={inputCls} />
        </Field>
        <Field id="hr-type" label="What happened" required>
          <select id="hr-type" value={f.type} onChange={set("type")} className={inputCls}>
            {RECORD_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </Field>
      </div>
      <Field id="hr-title" label="Short title" required>
        <input id="hr-title" value={f.title} maxLength={LIMITS.title} onChange={set("title")} placeholder="e.g. Fever and not eating" className={inputCls} />
      </Field>
      <Field id="hr-notes" label="Notes">
        <textarea id="hr-notes" rows={3} maxLength={LIMITS.recordNotes} value={f.notes} onChange={set("notes")} className={inputCls} />
      </Field>
      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
        <button type="button" onClick={onCancel} className={btnSecondary}>Cancel</button>
        <button type="submit" disabled={saving} className={btnPrimary}>{saving ? "Saving..." : "Add record"}</button>
      </div>
    </form>
  );
}

function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</dt>
      <dd className="mt-0.5 text-sm text-gray-900">{children || <span className="text-gray-400">Not added</span>}</dd>
    </div>
  );
}

export default function AnimalDrawer({ animalId, initialTab = "overview", onClose, onChanged, onDeleted }) {
  const [animal, setAnimal] = useState(null);
  const [loadErr, setLoadErr] = useState("");
  const [tab, setTab] = useState(initialTab);
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(null); // {kind, id?}
  const [busy, setBusy] = useState(false);
  const [vxForm, setVxForm] = useState(null); // "new" | vaccination object
  const [hrForm, setHrForm] = useState(false);

  const load = useCallback(async () => {
    setLoadErr("");
    try {
      const res = await api.get(`/api/animals/${animalId}`);
      setAnimal(res.data);
    } catch (err) {
      setLoadErr(errMsg(err, "Could not load this animal."));
    }
  }, [animalId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !editing && !confirm && onClose();
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, editing, confirm]);

  const updated = (a) => {
    setAnimal(a);
    onChanged?.();
  };

  const doConfirm = async () => {
    setBusy(true);
    try {
      if (confirm.kind === "animal") {
        await api.delete(`/api/animals/${animalId}`);
        toast.success("Animal removed.");
        onDeleted?.();
        return;
      }
      const path = confirm.kind === "vaccination" ? "vaccinations" : "health-records";
      const res = await api.delete(`/api/animals/${animalId}/${path}/${confirm.id}`);
      toast.success("Deleted.");
      updated(res.data);
      setConfirm(null);
    } catch (err) {
      toast.error(errMsg(err, "Could not delete. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const vaccinations = [...(animal?.vaccinations || [])].sort((a, b) => new Date(b.dateGiven) - new Date(a.dateGiven));
  const records = [...(animal?.healthRecords || [])].sort((a, b) => new Date(b.date) - new Date(a.date));
  const age = animal ? animalAgeText(animal.dateOfBirth) : "";

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside role="dialog" aria-modal="true" aria-labelledby="animal-drawer-title" className="flex h-full w-full sm:max-w-xl lg:max-w-2xl flex-col bg-gray-50 shadow-xl">
        <header className="flex items-start justify-between gap-3 border-b border-gray-200 bg-white px-4 sm:px-5 py-3">
          <div className="min-w-0">
            <h2 id="animal-drawer-title" className="truncate text-lg font-semibold text-gray-900">{animal?.name || "Animal details"}</h2>
            {animal && (
              <p className="mt-0.5 text-sm text-gray-600">
                {[animal.species, animal.breed, age].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
          <button type="button" onClick={onClose} aria-label="Close details" className="min-h-[44px] min-w-[44px] -mr-2 inline-flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100">
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <div role="tablist" aria-label="Animal sections" className="flex overflow-x-auto border-b border-gray-200 bg-white px-2 sm:px-4">
          {TABS.map((t) => {
            const Icon = t.icon;
            const on = tab === t.key;
            return (
              <button
                key={t.key}
                role="tab"
                id={`tab-${t.key}`}
                aria-selected={on}
                aria-controls={`panel-${t.key}`}
                onClick={() => setTab(t.key)}
                className={`inline-flex shrink-0 items-center gap-1.5 min-h-[48px] px-3 border-b-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 ${on ? "border-blue-600 text-blue-700" : "border-transparent text-gray-600 hover:text-gray-900"}`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5" role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
          {loadErr ? (
            <EmptyState icon={AlertTriangle} title="Could not load" description={loadErr} action={<button type="button" className={btnPrimary} onClick={load}>Try again</button>} />
          ) : !animal ? (
            <div className="space-y-3" aria-busy="true"><Skeleton className="h-24 w-full" /><Skeleton className="h-24 w-full" /></div>
          ) : tab === "overview" ? (
            <div className="space-y-4">
              <Panel
                title="Profile"
                actions={<StatusBadge tone={STATUS_TONE[animal.status] || "gray"}>{animal.status}</StatusBadge>}
              >
                <dl className="grid gap-4 sm:grid-cols-2">
                  <Detail label="Ear tag">{animal.tagNumber}</Detail>
                  <Detail label="Kind">{animal.species}</Detail>
                  <Detail label="Breed">{animal.breed}</Detail>
                  <Detail label="Sex">{animal.sex}</Detail>
                  <Detail label="Date of birth">{animal.dateOfBirth && `${fmtDate(animal.dateOfBirth)}${age ? ` (${age})` : ""}`}</Detail>
                  <Detail label="Weight">{animal.weightKg != null && animal.weightKg !== "" ? `${animal.weightKg} kg` : ""}</Detail>
                </dl>
                {animal.notes && (
                  <div className="mt-4 border-t border-gray-100 pt-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Notes</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-gray-800">{animal.notes}</p>
                  </div>
                )}
              </Panel>
              <div className="flex flex-col sm:flex-row gap-3">
                <button type="button" onClick={() => setEditing(true)} className={btnSecondary}><Pencil className="w-4 h-4" aria-hidden="true" />Edit details</button>
                <button type="button" onClick={() => setConfirm({ kind: "animal" })} className={`${btnSecondary} !text-red-700 !border-red-200 hover:!bg-red-50`}><Trash2 className="w-4 h-4" aria-hidden="true" />Remove animal</button>
              </div>
            </div>
          ) : tab === "vaccinations" ? (
            <div className="space-y-4">
              {!vxForm && (
                <button type="button" onClick={() => setVxForm("new")} className={`${btnPrimary} w-full sm:w-auto`}><Plus className="w-4 h-4" aria-hidden="true" />Add vaccination</button>
              )}
              {vxForm && (
                <VaccinationForm
                  key={vxForm === "new" ? "new" : vxForm._id}
                  animalId={animalId}
                  existing={vxForm === "new" ? null : vxForm}
                  onCancel={() => setVxForm(null)}
                  onDone={(a) => { updated(a); setVxForm(null); }}
                />
              )}
              {vaccinations.length === 0 && !vxForm ? (
                <EmptyState icon={Syringe} title="No vaccinations yet" description="Add each vaccine given. Set a next due date and we will remind you." />
              ) : (
                <ul className="space-y-3">
                  {vaccinations.map((v) => {
                    const d = v.nextDueDate ? daysUntil(v.nextDueDate) : null;
                    const overdue = d != null && d < 0;
                    return (
                      <li key={v._id} className="rounded-xl border border-gray-200 bg-white p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-gray-900">{v.vaccine}</p>
                            <p className="text-sm text-gray-600">Given {fmtDate(v.dateGiven)}{v.givenBy ? ` by ${v.givenBy}` : ""}</p>
                          </div>
                          {v.nextDueDate && <StatusBadge tone={overdue ? "red" : d <= 7 ? "amber" : "blue"}>{dueLabel(d)}</StatusBadge>}
                        </div>
                        {v.nextDueDate && <p className="mt-1 text-sm text-gray-600">Next due {fmtDate(v.nextDueDate)}</p>}
                        {v.notes && <p className="mt-1 text-sm text-gray-700">{v.notes}</p>}
                        <div className="mt-2 flex gap-2">
                          <button type="button" onClick={() => setVxForm(v)} aria-label={`Edit ${v.vaccine}`} className={`${btnSecondary} !px-3`}><Pencil className="w-4 h-4" aria-hidden="true" />Edit</button>
                          <button type="button" onClick={() => setConfirm({ kind: "vaccination", id: v._id })} aria-label={`Delete ${v.vaccine}`} className={`${btnSecondary} !px-3 !text-red-700`}><Trash2 className="w-4 h-4" aria-hidden="true" />Delete</button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {!hrForm && (
                <button type="button" onClick={() => setHrForm(true)} className={`${btnPrimary} w-full sm:w-auto`}><Plus className="w-4 h-4" aria-hidden="true" />Add record</button>
              )}
              {hrForm && <HealthForm animalId={animalId} onCancel={() => setHrForm(false)} onDone={(a) => { updated(a); setHrForm(false); }} />}
              {records.length === 0 && !hrForm ? (
                <EmptyState icon={HeartPulse} title="No health records yet" description="Note checkups, illness and treatment here. Completed doctor consultations are added automatically." />
              ) : (
                <ol className="relative border-l-2 border-gray-200 ml-2 space-y-4">
                  {records.map((r) => (
                    <li key={r._id} className="ml-4">
                      <span className="absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-blue-500" aria-hidden="true" />
                      <div className="rounded-xl border border-gray-200 bg-white p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge tone={RECORD_TONE[r.type] || "gray"}>{r.type}</StatusBadge>
                          {r.consultation && <StatusBadge tone="blue"><Stethoscope className="w-3 h-3 mr-1" aria-hidden="true" />From consultation</StatusBadge>}
                          <time className="text-xs text-gray-500 ml-auto">{fmtDate(r.date)}</time>
                        </div>
                        <p className="mt-2 text-sm font-semibold text-gray-900">{r.title}</p>
                        {r.notes && <p className="mt-1 whitespace-pre-wrap text-sm text-gray-700">{r.notes}</p>}
                        <button type="button" onClick={() => setConfirm({ kind: "record", id: r._id })} aria-label={`Delete record ${r.title}`} className={`${btnSecondary} !px-3 mt-2 !text-red-700`}><Trash2 className="w-4 h-4" aria-hidden="true" />Delete</button>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </div>
      </aside>

      {editing && animal && (
        <AnimalFormModal animal={animal} onClose={() => setEditing(false)} onSaved={(a) => { setEditing(false); setAnimal((p) => ({ ...p, ...a })); onChanged?.(); }} />
      )}
      {confirm && (
        <ConfirmDialog
          title={confirm.kind === "animal" ? `Remove ${animal?.name}?` : "Delete this entry?"}
          message={confirm.kind === "animal" ? "This animal and its records will be removed from your list." : "This cannot be undone."}
          confirmLabel={confirm.kind === "animal" ? "Remove" : "Delete"}
          busy={busy}
          onConfirm={doConfirm}
          onClose={() => setConfirm(null)}
        />
      )}
    </div>
  );
}
