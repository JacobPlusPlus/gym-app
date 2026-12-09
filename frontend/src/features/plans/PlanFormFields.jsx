import { LEVELS } from './planConstants';

const Field = ({ label, error, children }) => (
  <label className="pm-field">
    <span className="pm-label">{label}</span>
    {children}
    {error && (
      <small className="pm-error" role="alert">
        {error}
      </small>
    )}
  </label>
);

const PlanFormFields = ({ form, errors, submitted, categories, onChange }) => (
  <div className="pm-fields">
    <Field label="Plan name" error={submitted ? errors.name : ''}>
      <input
        className="pm-input"
        type="text"
        value={form.name}
        maxLength={100}
        placeholder="Name your plan"
        onChange={onChange('name')}
      />
    </Field>

    <Field label="Description">
      <textarea
        className="pm-input pm-textarea"
        rows={2}
        value={form.subtitle}
        maxLength={120}
        placeholder="What is this plan about?"
        onChange={onChange('subtitle')}
      />
    </Field>

    <div className="pm-row-fields">
      <Field label="Level">
        <select className="pm-input" value={form.difficulty} onChange={onChange('difficulty')}>
          {LEVELS.map((level) => (
            <option key={level} value={level}>
              {level}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Minutes" error={submitted ? errors.duration : ''}>
        <input
          className="pm-input"
          type="number"
          min="1"
          max="2147483647"
          inputMode="numeric"
          value={form.durationMin}
          onChange={onChange('durationMin')}
        />
      </Field>
    </div>

    <Field label="Focus" error={submitted ? errors.category : ''}>
      <input
        className="pm-input"
        type="text"
        list="pm-categories"
        maxLength={40}
        value={form.category}
        placeholder="Choose or type a focus"
        onChange={onChange('category')}
      />
      <datalist id="pm-categories">
        {categories.map((category) => (
          <option key={category} value={category} />
        ))}
      </datalist>
    </Field>
  </div>
);

export default PlanFormFields;
