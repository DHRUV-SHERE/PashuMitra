import { useState } from "react";
import toast from "react-hot-toast";
import { api } from "../../../config/api";
import { Modal, Field } from "./Modal";
import { SPECIES, SEXES, STATUSES, LIMITS, todayISO, toInputDate, errMsg, inputCls, btnPrimary, btnSecondary } from "./animalUtils";

/** Add (animal = null) or edit an animal. onSaved(animal) gets the server response. */
export default function AnimalFormModal({ animal, onClose, onSaved }) {
  const editing = !!animal;
  const [f, setF] = useState({
    name: animal?.name || "",
    tagNumber: animal?.tagNumber || "",
    species: animal?.species || "Cow",
    breed: animal?.breed || "",
    sex: animal?.sex || "Unknown",
    dateOfBirth: toInputDate(animal?.dateOfBirth),
    weightKg: animal?.weightKg ?? "",
    status: animal?.status || "Healthy",
    notes: animal?.notes || "",
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const validate = () => {
    const er = {};
    if (!f.name.trim()) er.name = "Please give your animal a name.";
    if (f.dateOfBirth && f.dateOfBirth > todayISO()) er.dateOfBirth = "Birth date cannot be in the future.";
    if (f.weightKg !== "") {
      const w = Number(f.weightKg);
      if (!Number.isFinite(w) || w < 0 || w > LIMITS.weightMax) er.weightKg = `Weight must be between 0 and ${LIMITS.weightMax} kg.`;
    }
    setErrors(er);
    return Object.keys(er).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    const body = {
      name: f.name.trim(),
      tagNumber: f.tagNumber.trim(),
      species: f.species,
      breed: f.breed.trim(),
      sex: f.sex,
      status: f.status,
      notes: f.notes.trim(),
      dateOfBirth: f.dateOfBirth || null,
      weightKg: f.weightKg === "" ? null : Number(f.weightKg),
    };
    setSaving(true);
    try {
      const res = editing ? await api.put(`/api/animals/${animal._id}`, body) : await api.post("/api/animals", body);
      toast.success(editing ? "Animal updated." : "Animal added.");
      onSaved(res.data);
    } catch (err) {
      toast.error(errMsg(err, "Could not save the animal. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  const err = (k) => errors[k] && <p id={`af-${k}-err`} className="mt-1 text-xs text-red-700">{errors[k]}</p>;
  const aria = (k) => ({ "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `af-${k}-err` : undefined });

  return (
    <Modal title={editing ? "Edit animal" : "Add animal"} onClose={onClose} wide>
      <form onSubmit={submit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="af-name" label="Name" required>
            <input id="af-name" value={f.name} onChange={set("name")} maxLength={LIMITS.name} placeholder="e.g. Lakshmi" className={inputCls} {...aria("name")} />
            {err("name")}
          </Field>
          <Field id="af-tag" label="Ear tag number" hint="Optional. The number on the ear tag.">
            <input id="af-tag" value={f.tagNumber} onChange={set("tagNumber")} maxLength={LIMITS.tagNumber} className={inputCls} />
          </Field>
          <Field id="af-species" label="Kind of animal" required>
            <select id="af-species" value={f.species} onChange={set("species")} className={inputCls}>
              {SPECIES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field id="af-breed" label="Breed">
            <input id="af-breed" value={f.breed} onChange={set("breed")} maxLength={LIMITS.breed} placeholder="e.g. Murrah, Gir, Jersey" className={inputCls} />
          </Field>
          <Field id="af-sex" label="Male or female">
            <select id="af-sex" value={f.sex} onChange={set("sex")} className={inputCls}>
              {SEXES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field id="af-status" label="Health status">
            <select id="af-status" value={f.status} onChange={set("status")} className={inputCls}>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field id="af-dob" label="Date of birth" hint="Optional. Used to show the age.">
            <input id="af-dob" type="date" value={f.dateOfBirth} max={todayISO()} onChange={set("dateOfBirth")} className={inputCls} {...aria("dateOfBirth")} />
            {err("dateOfBirth")}
          </Field>
          <Field id="af-weight" label="Weight (kg)" hint="Optional.">
            <input id="af-weight" type="number" inputMode="decimal" min="0" max={LIMITS.weightMax} step="0.1" value={f.weightKg} onChange={set("weightKg")} className={inputCls} {...aria("weightKg")} />
            {err("weightKg")}
          </Field>
        </div>
        <Field id="af-notes" label="Notes">
          <textarea id="af-notes" rows={3} value={f.notes} maxLength={LIMITS.notes} onChange={set("notes")} placeholder="Anything useful to remember" className={inputCls} />
        </Field>
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-1">
          <button type="button" onClick={onClose} className={btnSecondary}>Cancel</button>
          <button type="submit" disabled={saving} className={btnPrimary}>{saving ? "Saving..." : editing ? "Save changes" : "Add animal"}</button>
        </div>
      </form>
    </Modal>
  );
}
