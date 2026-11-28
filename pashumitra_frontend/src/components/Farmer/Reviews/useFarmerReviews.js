import { useCallback, useEffect, useState } from "react";
import { api } from "../../../config/api";

export const EDIT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

/** Loads this farmer's pending review prompts and written reviews. */
export default function useFarmerReviews() {
  const [pending, setPending] = useState([]);
  const [mine, setMine] = useState({});
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(async () => {
    try {
      const [p, m] = await Promise.all([api.get("/api/reviews/pending"), api.get("/api/reviews/mine")]);
      setPending(Array.isArray(p.data) ? p.data : []);
      const map = {};
      (Array.isArray(m.data) ? m.data : []).forEach((r) => {
        map[`${r.refModel}:${r.ref}`] = r;
      });
      setMine(map);
    } catch {
      /* ratings are optional; fail quietly */
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { pending, mine, loaded, reload };
}
