const workouts = {
  A: { title: 'Quadríceps e glúteos', exercises: [
    ['Leg press leve', 2, '10–12', '', 'Amplitude confortável'],
    ['Elevação de quadril', 3, '8–12'],
    ['Mesa ou cadeira flexora', 3, '10–12'],
    ['Abdução de quadril na máquina', 2, '12–15'],
    ['Panturrilha em pé com apoio', 3, '12–15'],
    ['Prancha lateral', 2, '20–30', 'segundos', '', true],
    ['Dead bug', 2, '8–10', '', '', true],
  ] },
  B: { title: 'Tronco e ombros', exercises: [
    ['Supino na máquina ou com halteres', 3, '8–12'],
    ['Remada baixa', 3, '8–12'],
    ['Puxada na frente', 3, '10–12'],
    ['Desenvolvimento sentado com halteres', 3, '8–10'],
    ['Elevação lateral com halteres leves', 3, '12–15'],
    ['Face pull na polia', 2, '12–15'],
    ['Pallof press no cabo', 2, '10', '', '', true],
  ] },
  C: { title: 'Posterior e controle', exercises: [
    ['Terra romeno com halteres leves', 3, '8–10'],
    ['Sentar e levantar de banco alto', 2, '8–10', '', 'Sem peso, se tolerado'],
    ['Cadeira flexora', 3, '10–12'],
    ['Extensão de quadril na polia com apoio', 2, '12', '', '', true],
    ['Panturrilha sentada', 3, '12–15'],
    ['Equilíbrio perto de um apoio', 2, '20–30', 'segundos', '', true],
    ['Prancha frontal', 2, '25–40', 'segundos'],
  ] },
};

for (const [letter, workout] of Object.entries(workouts)) {
  workout.exercises = workout.exercises.map(([name, sets, target, unit, note, sided], index) => ({
    id: letter + (index + 1), name, sets, target, unit: unit || 'repetições', note, sided,
  }));
}
const exercises = Object.values(workouts).flatMap(workout => workout.exercises);
const rowsFor = exercise => Array.from({ length: exercise.sets }, (_, index) =>
  (exercise.sided ? ['Esq.', 'Dir.'] : ['']).map(side => ({ number: index + 1, side }))).flat();
