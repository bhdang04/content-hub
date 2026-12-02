import { useEffect, useState } from "react";
import { Card } from "../ui";

type Text = { variants: string; text: string; hashtags: string };

/** A box you can edit; the edit is kept in this browser until you press Reset. */
function useKept(key: string, suggested: string) {
  const [kept, setKept] = useState(() => { try { return localStorage.getItem(key); } catch { return null; } });
  const set = (v: string | null) => {
    setKept(v);
    try { v === null ? localStorage.removeItem(key) : localStorage.setItem(key, v); } catch { /* private window: edit lasts until reload */ }
  };
  return [kept ?? suggested, kept !== null, set] as const;
}

function Copy({ label, value, onEdit, edited, onReset, prefix = "" }: {
  label: string; value: string; onEdit: (v: string) => void; edited: boolean; onReset: () => void; prefix?: string;
}) {
  const [done, setDone] = useState(false);
  const full = [prefix, value].filter(Boolean).join(" · ");
  const copy = async () => {
    try { await navigator.clipboard.writeText(full); setDone(true); setTimeout(() => setDone(false), 1500); } catch { /* select the box and copy by hand */ }
  };
  return (
    <div className="space-y-2">
      {prefix && <p className="text-muted text-sm">Added in front when you copy: {prefix}</p>}
      <textarea value={value} onChange={(e) => onEdit(e.target.value)} rows={5} aria-label={label}
                className="w-full rounded-lg border border-grid bg-transparent px-3 py-2 text-sm" />
      <div className="flex gap-2">
        <button onClick={copy} disabled={!full} className="rounded-lg border border-grid px-4 py-2 text-sm disabled:opacity-30">
          {done ? "Copied" : `Copy ${label}`}
        </button>
        {edited && <button onClick={onReset} className="rounded-lg border border-grid px-4 py-2 text-sm text-muted">Reset to suggested</button>}
      </div>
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

  const [text, textEdited, setText] = useKept("posttext.text", t?.text ?? "");
  const [tags, tagsEdited, setTags] = useKept("posttext.tags", t?.hashtags ?? "");
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold pt-2">Post text</h1>
      <Card title="Dance or song name" sub="Type it, then copy the two boxes into your post. The list is general: terms from your videos that worked across 3+ different sounds. Edit it any time.">
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} placeholder="no hands" aria-label="Dance or song name"
               className="w-full rounded-lg border border-grid bg-transparent px-3 py-2 text-sm" />
      </Card>
      {error && <p className="text-bad-text text-sm">{error}</p>}
      <Card title="Hidden text" sub="Paste into the post's search keywords. Your edits are saved in this browser."><Copy label="text" value={text} prefix={t?.variants ?? ""} edited={textEdited} onEdit={setText} onReset={() => setText(null)} /></Card>
      <Card title="Hashtags" sub="The ones you use most. Edit them too."><Copy label="hashtags" value={tags} edited={tagsEdited} onEdit={setTags} onReset={() => setTags(null)} /></Card>
    </div>
  );
}
