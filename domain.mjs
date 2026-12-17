import { string, demand } from "./server/core.mjs";
import { sanitize, sample } from "./lib/engine.mjs";
const run = (har) => {
  try {
    const report = sanitize(har);
    return { input: { har: report.har }, report };
  } catch (e) {
    demand(false, e.message);
  }
};
export default {
  id: "veilkit",
  kind: "metadata-har",
  validate(d) {
    return {
      title: string(d.title, "Copy title", 100),
      ...run(d.input?.har),
      note: "",
      requests: [],
    };
  },
  act(r, d) {
    const n = structuredClone(r);
    if (d.action === "calculate") Object.assign(n, run(d.input?.har));
    else if (d.action === "note")
      n.note = string(d.note, "Review note", 3000, false);
    else demand(false, "Unknown capture action.");
    return n;
  },
  columns: [
    { label: "Copy", value: (r) => r.title },
    { label: "Entries", value: (r) => r.report.entries },
    { label: "Status errors", value: (r) => r.report.errors },
  ],
  samples() {
    return [
      {
        title: "Browser capture · synthetic metadata",
        ...run(sample()),
        note: "Synthetic example. Original fields are never retained in this saved copy.",
        requests: [],
      },
    ];
  },
};
