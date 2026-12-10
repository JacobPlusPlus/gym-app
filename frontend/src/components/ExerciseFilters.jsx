const ExerciseFilters = ({
  searchQuery,
  selectedMuscleGroup,
  selectedEquipment,
  muscleGroups,
  equipmentOptions,
  hasActiveFilters,
  onSearchChange,
  onMuscleGroupChange,
  onEquipmentChange,
  onClear,
}) => (
  <section className="exercise-filters card" aria-label="Exercise filters">
    <label className="exercise-filter-field">
      <span>Search by name</span>
      <input
        className="input"
        type="search"
        placeholder="e.g. Bench Press"
        value={searchQuery}
        onChange={onSearchChange}
      />
    </label>

    <label className="exercise-filter-field">
      <span>Muscle group</span>
      <select className="input" value={selectedMuscleGroup} onChange={onMuscleGroupChange}>
        <option value="">All muscle groups</option>
        {muscleGroups.map((group) => (
          <option value={group} key={group}>
            {group}
          </option>
        ))}
      </select>
    </label>

    <label className="exercise-filter-field">
      <span>Equipment</span>
      <select className="input" value={selectedEquipment} onChange={onEquipmentChange}>
        <option value="">All equipment</option>
        {equipmentOptions.map((equipment) => (
          <option value={equipment} key={equipment}>
            {equipment}
          </option>
        ))}
      </select>
    </label>

    {hasActiveFilters && (
      <button className="btn btn-secondary exercise-clear-button" type="button" onClick={onClear}>
        Clear filters
      </button>
    )}
  </section>
)

export default ExerciseFilters
