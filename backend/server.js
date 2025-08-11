// quick proxy for the IMAGO ES test box
import express from "express";
import cors from "cors";
import morgan from "morgan";
import fetch from "node-fetch";
import dotenv from "dotenv";
import https from "https";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// I’ll keep these in env, with defaults so it runs out of the box
const ES_HOST = process.env.ES_HOST || "https://5.75.227.63";
const ES_PORT = process.env.ES_PORT || "9200";
const ES_INDEX = process.env.ES_INDEX || "imago";
const ES_USER = process.env.ES_USER || "elastic";
const ES_PASSWORD = process.env.ES_PASSWORD || "rQQtbktwzFqAJS1h8YjP";

// local dev origin
const CORS_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:5173";

// ES uses a self-signed cert. The brief says to ignore SSL issues.
const esHttpsAgent = ES_HOST.startsWith("https")
  ? new https.Agent({ rejectUnauthorized: false })
  : undefined;

app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json());
app.use(morgan("dev"));

// sanity ping
app.get("/health", (_req, res) => res.json({ ok: true }));

// tiny helper: map whatever DB the doc has to what the thumbnail server expects (st/sp)
function pickDb(v) {
  const x = String(v ?? "").toLowerCase();
  if (x === "st" || x === "sp") return x;
  if (x.includes("stock")) return "st";
  if (x.includes("sport")) return "sp";
  return "st"; // default, better to show something than nothing
}

// grab digits and pad to 10 for the media id; if there are no digits, return null
function toMedia10(any) {
  const digits = String(any ?? "").replace(/\D/g, "");
  return digits ? digits.padStart(10, "0") : null;
}

// quick and dirty guesser for media id across a few possible fields
function getMediaId(src, fallback) {
  return (
    toMedia10(src?.media_id) ||
    toMedia10(src?.mediaId) ||
    toMedia10(src?.bildnummer) ||
    toMedia10(src?.image_number) ||
    toMedia10(src?.nr) ||
    toMedia10(src?.mid) ||
    toMedia10(src?.id) ||
    toMedia10(fallback)
  );
}

// main search proxy
app.get("/api/search", async (req, res) => {
  const q = String(req.query.q ?? "");
  const size = Math.min(parseInt(req.query.size, 10) || 24, 60);
  const from = Math.max(parseInt(req.query.from, 10) || 0, 0);

  // simple query body; no explicit sort, ES will score when q is present
  const body = {
    query: q
      ? {
          simple_query_string: {
            query: q,
            fields: ["title^3", "caption^2", "description", "keywords"],
            default_operator: "and",
          },
        }
      : { match_all: {} },
    size,
    from,
    track_total_hits: true,
  };

  const url = `${ES_HOST}:${ES_PORT}/${ES_INDEX}/_search`;
  const auth = "Basic " + Buffer.from(`${ES_USER}:${ES_PASSWORD}`).toString("base64");

  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { Authorization: auth, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      agent: esHttpsAgent,
    });

    if (!r.ok) {
      const text = await r.text();
      // I want the raw ES error during review, makes debugging faster
      return res.status(r.status).json({ error: "Elasticsearch error", details: text });
    }

    const data = await r.json();
    const hits = (data.hits?.hits || []).map((h) => {
      const s = h._source || {};

      const db = pickDb(s.db ?? s.DB ?? s.database);
      const mediaId = getMediaId(s, h._id);

      // build thumbnail only if we found a numeric id
      const thumbUrl = mediaId
        ? `https://www.imago-images.de/bild/${db}/${mediaId}/s.jpg`
        : null;

      return {
        id: h._id,
        score: h._score ?? null,
        db,
        mediaId: mediaId || "",
        title: s.title || s.headline || s.caption || "Untitled",
        description: s.description || s.caption || "",
        photographer: s.photographer || s.credit || "",
        keywords: Array.isArray(s.keywords) ? s.keywords : s.keywords ? [s.keywords] : [],
        createdAt: s.createdAt || s.dateCreated || s.created || null,
        thumbUrl,
        raw: s, // I keep raw here for quick inspection in dev tools
      };
    });

    res.json({ total: data.hits?.total?.value ?? hits.length, items: hits });
  } catch (err) {
    console.error("ES proxy error:", err);
    res.status(500).json({ error: "Server error", message: err.message });
  }
});

// small helper for manual checks
app.get("/api/thumb/:db/:id", (req, res) => {
  const db = pickDb(req.params.db);
  const mediaId = toMedia10(req.params.id);
  if (!mediaId) return res.status(400).json({ error: "bad media id" });
  res.json({ url: `https://www.imago-images.de/bild/${db}/${mediaId}/s.jpg` });
});

app.listen(PORT, () => {
  console.log(`[imago-c3] proxy on http://localhost:${PORT}`);
  console.log(`ES -> ${ES_HOST}:${ES_PORT}/${ES_INDEX}`);
});
