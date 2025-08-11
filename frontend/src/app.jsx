import React, { useEffect, useState } from "react";
import SearchBar from "./components/SearchBar.jsx";
import MediaGrid from "./components/MediaGrid.jsx";

const PAGE = 24;

export default function App() {
  const [q, setQ] = useState("");
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [from, setFrom] = useState(0);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  async function fetchPage(reset) {
    try {
      setLoading(true);
      setErr("");
      const params = new URLSearchParams({
        q,
        size: String(PAGE),
        from: reset ? "0" : String(from)
      }).toString();

      const r = await fetch(`/api/search?${params}`);
      if (!r.ok) {
        const txt = await r.text();
        throw new Error(txt);
      }
      const data = await r.json();
      setTotal(data.total || 0);

      if (reset) {
        setItems(data.items || []);
        setFrom(PAGE);
      } else {
        setItems(prev => [...prev, ...(data.items || [])]);
        setFrom(prev => prev + PAGE);
      }
    } catch (e) {
      setErr(e.message || "Search failed");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // first load
    fetchPage(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSubmit(nextQ) {
    setQ(nextQ);
    setFrom(0);
    fetchPage(true);
  }

  const more = items.length < total;

  return (
    <div className="app">
      <header className="header">
        <h1>IMAGO Media Browser</h1>
        <p className="subtitle">Search the test index and skim thumbnails fast.</p>
      </header>

      <SearchBar onSubmit={handleSubmit} loading={loading} />

      {err && <div className="error">{err}</div>}

      <MediaGrid items={items} />

      <div className="footer">
        <button onClick={() => fetchPage(false)} disabled={loading || !more}>
          {loading ? "Loading..." : more ? "Load more" : "All caught up"}
        </button>
        <div className="count">
          {items.length} / {total}
        </div>
      </div>
    </div>
  );
}
