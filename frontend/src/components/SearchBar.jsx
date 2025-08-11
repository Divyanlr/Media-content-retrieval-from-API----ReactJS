import React, { useRef, useState } from "react";

export default function SearchBar({ onSubmit, loading }) {
  const [q, setQ] = useState("");
  const inputRef = useRef(null);

  const submit = (e) => {
    e.preventDefault();
    onSubmit(q.trim());
  };

  return (
    <form className="searchbar" onSubmit={submit}>
      <input
        ref={inputRef}
        type="text"
        placeholder="Search title, caption, description..."
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <button type="submit" disabled={loading}>
        {loading ? "Searching..." : "Search"}
      </button>
    </form>
  );
}
