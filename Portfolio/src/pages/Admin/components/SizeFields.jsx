import { MAX_SIZE, MIN_SIZE } from "../../../lib/pageImages";

/**
 * Width / height (px) and crop choice for one photo. Empty boxes keep the page's normal size;
 * `defaults` ({ width, height }) are shown as placeholders so you can see what that is.
 * value: { width, height, fit } where width/height are strings while editing.
 */
export default function SizeFields({ value, onChange, idPrefix, defaults = {} }) {
  const set = (key) => (e) => onChange({ ...value, [key]: e.target.value });
  const hasSize = value.width !== "" || value.height !== "" || value.fit !== "";

  return (
    <fieldset className="admin-size-fields">
      <legend>Size on the page</legend>
      <div className="admin-size-fields__row">
        <div className="admin-form-group">
          <label htmlFor={`${idPrefix}-w`}>Width (px)</label>
          <input
            id={`${idPrefix}-w`}
            type="number"
            inputMode="numeric"
            min={MIN_SIZE}
            max={MAX_SIZE}
            step={10}
            placeholder={defaults.width ? String(defaults.width) : "auto"}
            value={value.width}
            onChange={set("width")}
          />
        </div>
        <span className="admin-size-fields__x" aria-hidden="true">×</span>
        <div className="admin-form-group">
          <label htmlFor={`${idPrefix}-h`}>Height (px)</label>
          <input
            id={`${idPrefix}-h`}
            type="number"
            inputMode="numeric"
            min={MIN_SIZE}
            max={MAX_SIZE}
            step={10}
            placeholder={defaults.height ? String(defaults.height) : "auto"}
            value={value.height}
            onChange={set("height")}
          />
        </div>
        <div className="admin-form-group">
          <label htmlFor={`${idPrefix}-fit`}>If the shape differs</label>
          <select id={`${idPrefix}-fit`} value={value.fit} onChange={set("fit")}>
            <option value="">As usual</option>
            <option value="cover">Crop to fill the box</option>
            <option value="contain">Show the whole photo</option>
          </select>
        </div>
        {hasSize && (
          <button
            type="button"
            className="admin-btn admin-btn--small admin-btn--secondary admin-size-fields__reset"
            onClick={() => onChange({ ...value, width: "", height: "", fit: "" })}
          >
            Normal size
          </button>
        )}
      </div>
      <span className="admin-subtext">
        Leave a box empty to keep its normal size. Sizes are on a computer screen; on phones a photo never gets
        wider than the screen.
      </span>
    </fieldset>
  );
}
