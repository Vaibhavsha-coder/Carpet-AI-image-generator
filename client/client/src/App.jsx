import { useEffect, useRef, useState } from "react";

const API = import.meta.env.VITE_API_URL;

// a little emoji for each scene, keyed by the same keys as the server's prompts.js
const ICONS = {
  livingRoom: "🛋️",
  bedroom: "🛏️",
  hotelLobby: "🏨",
  closeUp: "🔍",
  topView: "📐",
};

export default function App() {
  const [categories, setCategories] = useState([]);
  const [selected, setSelected] = useState([]);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  const inputRef = useRef(null);

  // load the scene list from the server when the page opens
  useEffect(() => {
    fetch(`${API}/api/generate/categories`)
      .then((res) => res.json())
      .then(setCategories)
      .catch(() => setError("Could not reach the server. Is it running?"));
  }, []);

  // shared by the file picker and drag & drop
  const pickFile = (picked) => {
    if (!picked) return;
    if (!picked.type.startsWith("image/")) {
      return setError("Please choose an image file (PNG, JPG or WEBP)");
    }
    setError("");
    setFile(picked);
    setPreview(URL.createObjectURL(picked));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    pickFile(e.dataTransfer.files[0]);
  };

  const toggleCategory = (key) => {
    setSelected((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleGenerate = async () => {
    setError("");
    setImages([]);

    if (!file) return setError("Please upload a carpet image first");
    if (selected.length === 0) return setError("Pick at least one scene");

    const formData = new FormData();
    formData.append("carpet", file); // must match upload.single("carpet") on the server
    formData.append("categories", JSON.stringify(selected));

    try {
      setLoading(true);
      const res = await fetch(`${API}/api/generate`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message);
      setImages(data.images);
      if (data.errors?.length) setError(data.errors.join(" | "));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // the download attribute doesn't work across ports, so we fetch the image first
  const downloadImage = async (img) => {
    const res = await fetch(`${API}${img.imageUrl}`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `carpet-${img.category}.png`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page">
      {/* ---------- header ---------- */}
      <header className="hero">
        <span className="badge">AI Carpet Visualizer</span>
        <h1>
          See your carpet in <span className="highlight">any room</span>
        </h1>
        <p>
          Upload one photo of your carpet, pick the scenes you like, and get
          ready-to-share images in seconds.
        </p>
      </header>

      <main className="layout">
        {/* ---------- step 1: upload ---------- */}
        <section className="card">
          <h2>
            <span className="step">1</span> Upload your carpet
          </h2>

          <div
            className={`dropzone ${dragging ? "dragging" : ""}`}
            onClick={() => inputRef.current.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            {preview ? (
              <img className="preview" src={preview} alt="Your carpet" />
            ) : (
              <div className="dropzone-text">
                <div className="drop-icon">📤</div>
                <strong>Click to upload</strong> or drag and drop
                <small>PNG, JPG or WEBP, up to 10 MB</small>
              </div>
            )}
            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              onChange={(e) => pickFile(e.target.files[0])}
            />
          </div>

          {preview && (
            <button className="link-btn" onClick={() => inputRef.current.click()}>
              Change image
            </button>
          )}
        </section>

        {/* ---------- step 2: scenes ---------- */}
        <section className="card">
          <h2>
            <span className="step">2</span> Choose scenes
          </h2>

          <div className="chips">
            {categories.map((c) => (
              <button
                key={c.key}
                className={selected.includes(c.key) ? "chip active" : "chip"}
                onClick={() => toggleCategory(c.key)}
              >
                <span>{ICONS[c.key] || "🖼️"}</span> {c.label}
              </button>
            ))}
          </div>

          <button
            className="generate"
            onClick={handleGenerate}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="spinner" /> Generating...
              </>
            ) : (
              `✨ Generate ${selected.length ? `(${selected.length})` : ""}`
            )}
          </button>

          {loading && (
            <p className="hint">This can take 30 to 60 seconds, please wait.</p>
          )}
          {error && <div className="error">{error}</div>}
        </section>
      </main>

      {/* ---------- step 3: results ---------- */}
      {(loading || images.length > 0) && (
        <section className="results">
          <h2>
            <span className="step">3</span> Your results
          </h2>

          <div className="grid">
            {/* grey shimmering boxes while we wait */}
            {loading &&
              selected.map((key) => <div key={key} className="skeleton" />)}

            {images.map((img) => (
              <figure key={img.imageUrl} className="result">
                <img src={`${API}${img.imageUrl}`} alt={img.label} />
                <figcaption>
                  <span>{img.label}</span>
                  <button onClick={() => downloadImage(img)}>⬇ Download</button>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      <footer className="footer">Made with React, Node and Gemini</footer>
    </div>
  );
}