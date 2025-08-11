import React from "react";

function Card({ item }) {
  const { thumbUrl, title, description, photographer, db, mediaId } = item;

  // hide broken img to keep the card clean
  function handleImgError(e) {
    e.currentTarget.style.display = "none";
  }

  return (
    <div className="card">
      <div className="thumb">
        {thumbUrl ? (
          <img src={thumbUrl} alt={title} loading="lazy" onError={handleImgError} />
        ) : (
          <div style={{ color: "#9aa4b2", fontSize: 12 }}>No thumbnail</div>
        )}
      </div>
      <div className="meta">
        <div className="title" title={title}>{title}</div>
        {photographer && <div className="by">© {photographer}</div>}
        <div className="small">DB: {db || "n/a"} • ID: {mediaId || "n/a"}</div>
        {description && <div className="desc">{description}</div>}
      </div>
    </div>
  );
}

export default function MediaGrid({ items }) {
  if (!items || items.length === 0) {
    return <div className="empty">No results yet. Try a search.</div>;
  }

  return (
    <div className="grid">
      {items.map((it) => (
        <Card key={`${it.db}-${it.mediaId}-${it.id}`} item={it} />
      ))}
    </div>
  );
}
