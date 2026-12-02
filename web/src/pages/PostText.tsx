import { useEffect, useState } from "react";
import { Card } from "../ui";

type Text = { text: string; hashtags: string };

function Copy({ label, value }: { label: string; value: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1500); } catch { /* the text box is selectable: copy by hand */ }
  };
  return (
    <div className="space-y-2">
      <textarea readOnly value={value} rows={5} aria-label={label} onFocus={(e) => e.target.select()}
                className="w-full rounded-lg border border-grid bg-transparent px-3 py-2 text-sm" />
      <button onClick={copy} disabled={!value} className="rounded-lg border border-grid px-4 py-2 text-sm disabled:opacity-30">
        {done ? "Copied" : `Copy ${label}`}
      </button>
    </div>
  );
}

/** Hidden text + hashtags to paste when you post. Type the dance or song name; the rest comes from your own videos' search terms. */
export default function PostTextPage({ version }: { version: number }) {
  const [name, setName] = useState("");
  const [t, setT] = useState<Text>();
  const [error, setError] = useState("");
  useEffect(() => {
    const id = setTimeout(() => {  // wait for a pause in typing
      fetch(`/api/posttext?name=${encodeURIComponent(name)}`)
        .then(async (r) => (r.ok ? r.json() : Promise.reject((await r.json().catch(() => ({}))).detail ?? r.statusText)))
        .then((d: Text) => { setT(d); setError(""); })
        .catch((e) => setError(String(e)));
    }, 250);
    return () => clearTimeout(id);
  }, [name, version]);

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold pt-2">Post text</h1>
      <Card title="Dance or song name" sub="Type it, then copy the two boxes into your post. Terms come from your own videos' searches.">
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} placeholder="no hands" aria-label="Dance or song name"
               className="w-full rounded-lg border border-grid bg-transparent px-3 py-2 text-sm" />
      </Card>
      {error && <p className="text-bad-text text-sm">{error}</p>}
      <Card title="Hidden text" sub="Paste into the post's search keywords."><Copy label="text" value={t?.text ?? ""} /></Card>
      <Card title="Hashtags" sub="The ones you use most."><Copy label="hashtags" value={t?.hashtags ?? ""} /></Card>
    </div>
  );
}
