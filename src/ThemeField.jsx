import { SUGGESTED_THEMES } from "./constants.js";

export default function ThemeField({ theme, setTheme }) {
  return (
    <div className="field">
      <label htmlFor="theme">Theme</label>
      <input
        id="theme"
        type="text"
        value={theme}
        placeholder="e.g. GLP-1 exposure, AI capex, tariff risk"
        onChange={(e) => setTheme(e.target.value)}
      />
      <div className="theme-chips" style={{ marginTop: 8 }}>
        {SUGGESTED_THEMES.map((t) => (
          <button key={t} type="button" className="chip" onClick={() => setTheme(t)}>
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}
