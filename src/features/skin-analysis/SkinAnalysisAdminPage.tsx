"use client";

import { useCallback, useEffect, useState } from "react";

import { bnbApiUrl } from "@/lib/bnb-api";

const api = (path: string) => bnbApiUrl(path);

type Settings = {
  system_enabled: boolean;
  provider_enabled: boolean;
  questions_only_fallback: boolean;
  hard_kill_switch: boolean;
  daily_analysis_cap: number;
  monthly_analysis_cap: number;
  estimated_units_per_analysis: number;
  estimated_cost_per_unit_bdt: number;
  daily_cost_cap_bdt: number;
  monthly_cost_cap_bdt: number;
  warning_threshold_percent: number;
};

type Summary = {
  total?: number;
  success_rate?: number;
  errors?: number;
  retries?: number;
  face_too_small?: number;
  avg_latency_ms?: number | null;
  estimated_units?: number;
  known_units?: number;
  unknown_usage_count?: number;
  provider_attempts?: number;
  answer_only_results?: number;
  photo_results?: number;
  contactable_leads?: number;
  open_contactable_leads?: number;
  converted_contactable_leads?: number;
  review_only_leads?: number;
  estimated_cost_bdt?: number;
  passport_saves?: number;
  product_clicks?: number;
  add_to_bag?: number;
  routine_add_to_bag?: number;
};

type Funnel = {
  analysis_started?: number;
  analysis_completed?: number;
  result_viewed?: number;
  product_clicked?: number;
  add_to_bag?: number;
  routine_add_to_bag?: number;
  passport_saved?: number;
};

type AdvisorLead = {
  id: number; public_session_id: string; channel: string; contact_name: string | null;
  phone: string | null; contact_consent_recorded?: boolean; pilot_verified?: boolean;
  status: string; created_at: string; updated_at?: string; top_concern?: string | null;
};

const leadStatuses = ["new", "contacted", "in_conversation", "follow_up", "converted", "closed"] as const;
type LeadStatus = typeof leadStatuses[number];

type MetricsResponse = {
  success?: boolean;
  summary?: Summary;
  funnel?: Funnel;
  recent_handoffs?: AdvisorLead[];
  error?: string;
};

type PilotStatus = {
  pilot_enabled: boolean; provider_allowed: boolean; issuance_enabled: boolean; issuance_ready: boolean;
  free_snapshot_valid: boolean; over_capacity: boolean; maximum_attempts: number; reserved_attempts: number;
  active_unclaimed: number; issuable_slots: number; units_per_attempt: number; reserved_units_budget: number;
  recorded_units: number; unknown_usage_attempts: number; maximum_remaining_units: number;
  last_verified_free_units: number | null; balance_verified_at: string | null; balance_snapshot_age_seconds: number | null;
  last_verified_auto_refill_off: boolean; last_verified_paid_units_zero: boolean;
  provider_attempts_today: number; provider_attempts_month: number; questions_only_available: boolean; provider_gate_reasons: string[];
};

type SettingsResponse = {
  success?: boolean;
  can_manage?: boolean;
  settings?: Settings;
  error?: string;
};

const defaults: Settings = {
  system_enabled: true,
  provider_enabled: true,
  questions_only_fallback: true,
  hard_kill_switch: false,
  daily_analysis_cap: 100,
  monthly_analysis_cap: 3000,
  estimated_units_per_analysis: 1,
  estimated_cost_per_unit_bdt: 0,
  daily_cost_cap_bdt: 500,
  monthly_cost_cap_bdt: 5000,
  warning_threshold_percent: 80,
};

function adminToken() {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem("brandnbeauty_admin_token") || "";
}

function authHeaders(extra?: HeadersInit): HeadersInit {
  const token = adminToken();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(extra || {}),
  };
}

function Toggle({
  label,
  checked,
  danger,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  danger?: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition disabled:opacity-50 ${
        danger ? "border-rose-200 bg-rose-50" : "border-slate-200 bg-white"
      }`}
    >
      <span className={`text-sm font-semibold ${danger ? "text-rose-800" : "text-slate-800"}`}>
        {label}
      </span>
      <span
        className={`relative h-7 w-12 rounded-full ${checked ? (danger ? "bg-rose-600" : "bg-[#527B86]") : "bg-slate-300"}`}
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? "left-6" : "left-1"}`}
        />
      </span>
    </button>
  );
}

export default function SkinAnalysisAdminPage() {
  const [settings, setSettings] = useState<Settings>(defaults);
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null);
  const [pilotStatus, setPilotStatus] = useState<PilotStatus | null>(null);
  const [canManage, setCanManage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [leadSaving, setLeadSaving] = useState<number | null>(null);
  const [leadDrafts, setLeadDrafts] = useState<Record<number, LeadStatus>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setNotice("");
    setCanManage(false);
    setMetrics(null);
    setPilotStatus(null);
    setLeadDrafts({});
    try {
      const [m, s, pilotResponse] = await Promise.all([
        fetch(api("skin-analysis/admin/metrics.php?range=30d"), {
          cache: "no-store",
          headers: authHeaders(),
        }),
        fetch(api("skin-analysis/admin/get_settings.php"), {
          cache: "no-store",
          headers: authHeaders(),
        }),
        fetch(api("skin-analysis/admin/pilot_status.php"), { cache:"no-store", headers:authHeaders() }).catch(()=>null),
      ]);

      const md = (await m.json()) as MetricsResponse;
      const sd = (await s.json()) as SettingsResponse;

      setMetrics(m.ok && md.success ? md : null);
      if (sd.settings) setSettings(sd.settings);
      setCanManage(Boolean(sd.can_manage && s.ok && m.ok && md.success));
      if (pilotResponse?.ok) { const pd=await pilotResponse.json().catch(()=>null); if(pd?.success && pd.pilot) setPilotStatus(pd.pilot as PilotStatus); }

      if (!m.ok || !s.ok) {
        setNotice(
          "Admin authentication was not accepted by the Skin Analysis backend. Sign in to the current BrandnBeauty admin first.",
        );
      }
    } catch {
      setNotice("Skin Analysis backend is unavailable.");
      setCanManage(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(next: Settings) {
    if (!canManage || saving) return;
    setSaving(true);
    setNotice("");
    try {
      const response = await fetch(api("skin-analysis/admin/update_settings.php"), {
        method: "POST",
        headers: authHeaders({ "content-type": "application/json" }),
        body: JSON.stringify(next),
      });

      const data = (await response.json()) as SettingsResponse;
      if (!response.ok || !data.settings) {
        setNotice(data.error || "Settings update was rejected.");
        void load();
        return;
      }

      setSettings(data.settings);
      setNotice("Skin Analysis controls updated.");
    } catch {
      setNotice("Could not update Skin Analysis controls.");
      void load();
    } finally {
      setSaving(false);
    }
  }

  function patch<K extends keyof Settings>(key: K, value: Settings[K]) {
    const next = { ...settings, [key]: value };
    setSettings(next);
    void save(next);
  }

  async function saveLead(lead: AdvisorLead) {
    const next = leadDrafts[lead.id];
    if (!canManage || leadSaving !== null || !lead.contact_consent_recorded || !next || next === lead.status) return;
    setLeadSaving(lead.id);
    setNotice("");
    try {
      const r = await fetch(api("skin-analysis/admin/update_handoff.php"), {
        method: "POST", headers: authHeaders({ "content-type": "application/json" }),
        body: JSON.stringify({ id: lead.id, status: next, expected_status: lead.status }),
      });
      const body = await r.json();
      if (!r.ok || !body.success) throw new Error("Lead status not saved. Refresh and review.");
      await load();
      setNotice("Advisor lead status saved.");
    } catch {
      setNotice("Lead status not saved. Refresh and review.");
    } finally {
      setLeadSaving(null);
    }
  }

  const summary = metrics?.summary || {};
  const metric = (value: number | undefined) => metrics && value !== undefined ? value : "—";
  const funnel = metrics?.funnel || {};
  const blocked =
    settings.hard_kill_switch ||
    !settings.system_enabled ||
    !settings.provider_enabled;

  return (
    <main className="space-y-6 p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-bold tracking-[0.14em] text-[#527B86]">
            AI SKIN ANALYSIS
          </div>
          <h1 className="mt-1 text-3xl font-semibold text-slate-900">
            Control Center
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Provider status, safety controls, pilot usage and funnel.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold"
        >
          Refresh
        </button>
      </div>

      <div
        className={`rounded-2xl border p-4 text-sm ${
          blocked
            ? "border-amber-200 bg-amber-50 text-amber-800"
            : "border-emerald-200 bg-emerald-50 text-emerald-800"
        }`}
      >
        <strong>{!canManage ? "Provider status unavailable" : blocked ? "Provider protected / blocked" : "Provider configured"}</strong>
        <span className="ml-2">
          {!canManage ? "Sign in or refresh to read settings." : settings.hard_kill_switch
            ? "Hard Kill is ON."
            : blocked
              ? "Questions-only fallback should remain available."
              : "Selfie still requires a valid invitation and available free quota."}
        </span>
      </div>

      {notice ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
          {notice}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Analyses", metric(summary.total)],
          ["Answers-only results", metric(summary.answer_only_results)],
          ["Photo results", metric(summary.photo_results)],
          ["Provider attempts", metric(summary.provider_attempts)],
          ["Recorded units", metric(summary.known_units)],
          ["Unknown usage", metric(summary.unknown_usage_count)],
          ["Budget estimate (not bill)", metrics && summary.estimated_cost_bdt !== undefined ? `৳ ${Math.round(summary.estimated_cost_bdt).toLocaleString("en-US")}` : "—"],
          ["Open consented leads", metric(summary.open_contactable_leads)],
          ["Converted leads", metric(summary.converted_contactable_leads)],
          ["Review-only leads", metric(summary.review_only_leads)],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {label}
            </div>
            <div className="mt-2 text-2xl font-semibold text-slate-900">
              {loading ? "…" : value}
            </div>
          </div>
        ))}
      </div>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="text-lg font-semibold text-slate-900">Selfie pilot capacity</h2>
            <p className="mt-1 text-xs text-slate-500">Read-only status of the invite-only pilot. No invitation is issued from this panel.</p></div>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${pilotStatus?.issuance_ready ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>{!pilotStatus ? "STATUS UNAVAILABLE" : pilotStatus.issuance_ready ? "READY FOR VERIFIED INVITE" : "NEW INVITES NOT READY"}</span>
        </div>
        {!pilotStatus ? <p className="mt-4 text-sm text-slate-500">{loading ? "Loading pilot status…" : "Pilot status could not be verified. Refresh; do not assume remaining units."}</p> : <>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ["Reserved attempts", `${pilotStatus.reserved_attempts} / ${pilotStatus.maximum_attempts}`],
              ["Unclaimed active invites", pilotStatus.active_unclaimed],
              ["Unallocated slots", pilotStatus.issuable_slots],
              ["Per attempt budget", `${pilotStatus.units_per_attempt} units`],
              ["Reserved budget", `${pilotStatus.reserved_units_budget} units`],
              ["Provider-recorded units", pilotStatus.recorded_units],
              ["Unknown attempt usage", pilotStatus.unknown_usage_attempts],
              ["Maximum remaining budget", `${pilotStatus.maximum_remaining_units} units`],
            ].map(([label,value])=><div key={label} className="rounded-2xl bg-slate-50 p-4"><div className="text-xs text-slate-500">{label}</div><div className="mt-1 text-xl font-semibold">{value}</div></div>)}
          </div>
          <div className="mt-4 rounded-xl border border-slate-200 p-4 text-sm">
            <p><strong>Last verified free balance:</strong> {pilotStatus.last_verified_free_units ?? "Unknown"}{pilotStatus.last_verified_free_units !== null ? " units" : ""}</p>
            <p className="mt-1 text-xs text-slate-500">{pilotStatus.balance_verified_at || "No verified timestamp"} · {pilotStatus.free_snapshot_valid ? "Snapshot eligible (≤24 hours, adequate balance)" : "Snapshot stale or insufficient"}.</p>
            <p className="mt-2">Auto-refill: {pilotStatus.last_verified_auto_refill_off ? "Off at verification" : "Not verified off"} · Paid units: {pilotStatus.last_verified_paid_units_zero ? "Zero at verification" : "Zero not verified"}</p>
            <p className="mt-2">Provider: {pilotStatus.provider_allowed ? "Budget gate open" : "Budget gate closed"} · Questions-only: {pilotStatus.questions_only_available ? "Available" : "Unavailable"}.</p>
            {pilotStatus.over_capacity || pilotStatus.recorded_units > pilotStatus.reserved_units_budget ? <p className="mt-2 text-sm font-bold text-rose-700">Review pilot quota discrepancy before issuing an invitation.</p> : null}
            {!pilotStatus.provider_allowed && pilotStatus.provider_gate_reasons.length ? <p className="mt-2 text-xs text-amber-700">{pilotStatus.provider_gate_reasons.map(reason=>reason.replaceAll("_"," ")).join(" · ")}</p> : null}
            <p className="mt-2 text-xs text-slate-500">This is a saved verification, not the live billing balance. Reserved units are a conservative ceiling; provider records can be incomplete. Questions-only results do not consume selfie units.</p>
          </div>
        </>}
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Pilot controls</h2>
            <p className="mt-1 text-xs text-slate-500">
              Uses the existing BrandnBeauty admin token. No second login.
            </p>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${canManage ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
            {canManage ? "MANAGE ENABLED" : "READ ONLY"}
          </span>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <Toggle
            label="System enabled"
            checked={settings.system_enabled}
            disabled={!canManage || saving}
            onChange={(v) => patch("system_enabled", v)}
          />
          <Toggle
            label="Provider enabled"
            checked={settings.provider_enabled}
            disabled={!canManage || saving}
            onChange={(v) => patch("provider_enabled", v)}
          />
          <Toggle
            label="Questions-only fallback"
            checked={settings.questions_only_fallback}
            disabled={!canManage || saving}
            onChange={(v) => patch("questions_only_fallback", v)}
          />
          <Toggle
            label="Hard Kill Switch"
            checked={settings.hard_kill_switch}
            danger
            disabled={!canManage || saving}
            onChange={(v) => patch("hard_kill_switch", v)}
          />
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Pilot funnel</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Started", funnel.analysis_started || 0],
            ["Completed", funnel.analysis_completed || 0],
            ["Result viewed", funnel.result_viewed || 0],
            ["Product clicked", funnel.product_clicked || 0],
            ["Add to Bag", funnel.add_to_bag || 0],
            ["Full routine", funnel.routine_add_to_bag || 0],
            ["Passport saved", funnel.passport_saved || 0],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-2xl bg-slate-50 p-4">
              <div className="text-xs text-slate-500">{label}</div>
              <div className="mt-1 text-xl font-semibold">{value}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Advisor follow-up queue</h2>
        <p className="mt-1 text-xs text-slate-500">Latest 30 days; up to 12 prioritized records. Contact only when explicit consent is recorded. A converted status is an advisor note, not a verified sale.</p>
        {!metrics ? <p className="mt-4 text-sm">Queue unavailable. Sign in or refresh.</p> : !metrics.recent_handoffs?.length ? <p className="mt-4 text-sm">No advisor handoffs in this period.</p> :
          <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm">
            <thead><tr className="border-b text-slate-500"><th className="py-2">Lead</th><th>Concern</th><th>Contact</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>{metrics.recent_handoffs.map(lead => {
              const consent = lead.contact_consent_recorded === true;
              const draft = leadDrafts[lead.id] || lead.status;
              return <tr key={lead.id} className="border-b align-top">
                <td className="py-3 pr-3"><strong>{consent ? lead.contact_name || `Lead #${lead.id}` : `Lead #${lead.id}`}</strong><div className="text-xs text-slate-500">{lead.created_at} · {lead.channel}</div>{lead.pilot_verified && consent ? <span className="text-xs text-emerald-700">Verified selfie pilot</span> : null}</td>
                <td className="py-3 pr-3">{lead.top_concern || "—"}</td>
                <td className="py-3 pr-3">{consent ? lead.phone || "—" : <span className="text-xs text-amber-700">Review only · no consent evidence</span>}</td>
                <td className="py-3 pr-3">{consent && canManage ? <select aria-label={`Lead ${lead.id} status`} className="rounded border p-2" value={draft} disabled={leadSaving !== null} onChange={e => {const value = e.target.value as LeadStatus; if(leadStatuses.includes(value)) setLeadDrafts(prev=>({...prev,[lead.id]:value}));}}>{leadStatuses.map(status=><option key={status} value={status}>{status.replaceAll("_"," ")}</option>)}</select> : lead.status}</td>
                <td className="py-3"><button type="button" className="rounded border px-3 py-2 disabled:opacity-50" disabled={!consent || !canManage || leadSaving !== null || draft === lead.status} onClick={()=>void saveLead(lead)}>Save status</button></td>
              </tr>;
            })}</tbody>
          </table></div>}
      </section>

      <p className="text-xs text-slate-500">
        The budget estimate counts recorded provider attempts and conservatively estimates unknown attempt units. It is not the amount billed. Answers-only use does not consume YouCam units.
      </p>
    </main>
  );
}
