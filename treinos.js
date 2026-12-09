const legacyWorkouts = {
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

for (const [letter, workout] of Object.entries(legacyWorkouts)) {
  workout.exercises = workout.exercises.map(([name, sets, target, unit, note, sided], index) => ({
    id: letter + (index + 1), name, sets, target, unit: unit || 'repetições', note, sided: Boolean(sided), lower: (letter === 'A' || letter === 'C') && index < (letter === 'A' ? 5 : 6),
  }));
}
const rowsFor = exercise => Array.from({ length: exercise.sets }, (_, index) =>
  (exercise.sided ? ['Esq.', 'Dir.'] : ['']).map(side => ({ number: index + 1, side }))).flat();

const appVersion = '1.3';
const workouts = {
  A: { title: 'Push + Quadríceps', exercises: [
    ['machine-chest-press', 'Supino máquina', 3, '10–12', 'Peitoral, tríceps e deltoide anterior', 'Força de empurrar em flexões e burpees.'],
    ['machine-incline-press', 'Supino inclinado máquina', 3, '10–12', 'Peitoral superior, tríceps e deltoide anterior', 'Força de empurrar em ângulos mais altos.'],
    ['machine-shoulder-press', 'Desenvolvimento máquina', 3, '10–12', 'Deltoides e tríceps', 'Força para presses e sustentação acima da cabeça.'],
    ['cable-lateral-raise', 'Elevação lateral na polia', 2, '12–15', 'Deltoide lateral', 'Resistência dos ombros durante séries acima da cabeça.', true],
    ['cable-rope-pushdown', 'Tríceps corda', 3, '12', 'Tríceps', 'Extensão dos cotovelos em flexões e presses.'],
    ['machine-leg-extension', 'Cadeira extensora', 2, '12', 'Quadríceps', 'Fortalecimento progressivo da extensão do joelho para agachamentos.', false, true],
    ['A4', 'Cadeira abdutora', 2, '15', 'Glúteos médio e mínimo', 'Controle do quadril e alinhamento dos joelhos em agachamentos.', false, true],
  ] },
  B: { title: 'Pull + Core', exercises: [
    ['lat-pulldown', 'Puxada alta frontal', 3, '10–12', 'Dorsais e bíceps', 'Força de puxada vertical para barras.'],
    ['B2', 'Remada baixa', 3, '10–12', 'Dorsais, romboides e bíceps', 'Força de puxada e controle escapular.'],
    ['machine-lever-row', 'Remada articulada máquina', 3, '10–12', 'Dorsais, trapézio médio e bíceps', 'Força de puxada horizontal e estabilidade das escápulas.'],
    ['machine-reverse-fly', 'Crucifixo inverso máquina', 2, '15', 'Deltoide posterior e romboides', 'Resistência da parte posterior dos ombros em puxadas.'],
    ['B6', 'Face pull na polia', 2, '15', 'Deltoide posterior, trapézio e rotadores externos', 'Controle dos ombros em puxadas e posições acima da cabeça.'],
    ['machine-preacher-curl', 'Rosca Scott máquina', 3, '12', 'Bíceps e braquial', 'Resistência dos flexores do cotovelo em barras.'],
    ['machine-crunch', 'Abdominal máquina', 3, '15', 'Reto abdominal', 'Resistência do tronco em séries de exercícios abdominais.'],
    ['cable-seated-pallof', 'Pallof press sentado na polia', 2, '12', 'Oblíquos e estabilizadores do tronco', 'Controle da rotação do tronco sob cargas assimétricas.', true],
  ] },
  C: { title: 'Lower Body', exercises: [
    ['machine-45-leg-press', 'Leg press 45°', 3, '12', 'Quadríceps e glúteos', 'Força de extensão de joelhos e quadris para agachamentos.', false, true],
    ['machine-leg-extension', 'Cadeira extensora', 2, '12', 'Quadríceps', 'Fortalecimento progressivo da extensão do joelho para agachamentos.', false, true],
    ['C3', 'Cadeira flexora', 3, '12', 'Isquiotibiais', 'Fortalecimento da parte posterior da coxa e suporte ao controle dos joelhos.', false, true],
    ['machine-hip-thrust', 'Elevação pélvica máquina', 3, '12', 'Glúteos e isquiotibiais', 'Força de extensão do quadril para levantamentos.', false, true],
    ['A4', 'Cadeira abdutora', 2, '15', 'Glúteos médio e mínimo', 'Controle do quadril e alinhamento dos joelhos em agachamentos.', false, true],
    ['C5', 'Panturrilha sentada', 3, '15', 'Sóleo', 'Resistência do tornozelo em corridas e saltos.', false, true],
    ['machine-back-extension', 'Extensão lombar máquina', 3, '12', 'Eretores da coluna', 'Resistência do tronco durante levantamentos.'],
  ] },
};

for (const workout of Object.values(workouts)) {
  workout.exercises = workout.exercises.map(([id, name, sets, target, muscle, purpose, sided = false, lower = false]) =>
    ({ id, name, sets, target, muscle, purpose, sided, lower, unit: 'repetições' }));
}

const uniqueExercises = list => [...new Map(list.map(exercise => [exercise.id, exercise])).values()];
const defaultExercises = uniqueExercises(Object.values(workouts).flatMap(workout => workout.exercises));
