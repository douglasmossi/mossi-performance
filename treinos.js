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

const appVersion = '1.6';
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
    ['cable-straight-arm-pulldown', 'Pulldown com braço estendido na polia', 3, '12–15', 'Dorsais e redondo maior', 'Força de puxada com os braços estendidos, como no kipping e no toes to bar.'],
    ['B6', 'Face pull na polia', 3, '15', 'Deltoide posterior, trapézio e rotadores externos', 'Controle dos ombros em puxadas e posições acima da cabeça.'],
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

// Ficha B da versão 1.4. Uma sessão do B iniciada antes da atualização termina com esta ficha,
// para que as séries já registradas da remada articulada e do crucifixo inverso não se percam.
const previousWorkouts = {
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
};

const exerciseFromRow = ([id, name, sets, target, muscle, purpose, sided = false, lower = false]) =>
  ({ id, name, sets, target, muscle, purpose, sided, lower, unit: 'repetições' });
for (const workout of [...Object.values(workouts), ...Object.values(previousWorkouts)]) {
  workout.exercises = workout.exercises.map(exerciseFromRow);
}

const uniqueExercises = list => [...new Map(list.map(exercise => [exercise.id, exercise])).values()];
// Exercícios que saíram da ficha ativa continuam no catálogo: o histórico e os gráficos de evolução
// seguem com os mesmos IDs, e eles podem voltar por Substituir aparelho.
const defaultExercises = uniqueExercises([
  ...Object.values(workouts).flatMap(workout => workout.exercises),
  ...Object.values(previousWorkouts).flatMap(workout => workout.exercises),
]);

const exerciseGuides = {
  'machine-chest-press': 'Ajuste o banco para que as manoplas fiquem na altura do peito. Com as costas apoiadas, empurre à frente e volte devagar.',
  'machine-incline-press': 'Ajuste o banco para começar com as manoplas junto à parte alta do peito. Empurre para cima e à frente, acompanhando a trajetória da máquina.',
  'machine-shoulder-press': 'Com as costas apoiadas, comece com as manoplas perto da altura dos ombros. Empurre para cima e volte ao início sem arquear a lombar.',
  'cable-lateral-raise': 'Fique de lado para a polia baixa e segure a manopla com a mão mais distante. Eleve o braço ao lado até perto da altura do ombro e desça devagar. Repita do outro lado.',
  'cable-rope-pushdown': 'Prenda a corda na polia alta e mantenha os cotovelos junto ao tronco. Estenda os cotovelos para baixar a corda e volte com controle.',
  'machine-leg-extension': 'Ajuste o encosto para alinhar os joelhos ao eixo da máquina e posicione o rolo acima dos tornozelos. Estenda os joelhos na amplitude liberada e abaixe devagar.',
  'A4': 'Sente-se com as costas apoiadas e as almofadas na parte externa das coxas. Afaste as pernas e retorne devagar, sem embalar o tronco.',
  'lat-pulldown': 'Sente-se com as coxas sob o apoio. Puxe a barra à frente do corpo em direção à parte alta do peito e deixe-a subir com controle.',
  'B2': 'Sente-se de frente para a polia baixa, com os pés nos apoios. Puxe a manopla em direção ao abdômen e estenda os braços devagar, mantendo o tronco estável.',
  'machine-lever-row': 'Ajuste o assento e encoste o peito no apoio, se houver. Puxe as manoplas em direção ao tronco e estenda os braços com controle.',
  'machine-reverse-fly': 'Sente-se de frente para o encosto da máquina. Com os cotovelos levemente flexionados, abra os braços para os lados e retorne devagar.',
  'cable-straight-arm-pulldown': 'De pé, de frente para a polia alta, segure a barra reta ou a corda com os braços estendidos e o tronco levemente inclinado à frente. Com os cotovelos quase retos, leve a barra até perto das coxas e suba devagar.',
  'B6': 'Prenda uma corda à polia na altura do rosto. Puxe as pontas em direção às laterais do rosto, com os cotovelos abrindo, e retorne devagar.',
  'machine-preacher-curl': 'Apoie a parte de cima dos braços na almofada do banco Scott. Flexione os cotovelos para trazer as manoplas em sua direção e abaixe com controle.',
  'machine-crunch': 'Ajuste o assento e posicione-se conforme os apoios da máquina. Aproxime o peito da pelve, flexionando o tronco, e retorne com controle.',
  'cable-seated-pallof': 'Sente-se de lado para a polia, com a manopla na altura do peito. Estenda os braços à frente sem deixar a polia girar o tronco. Retorne e troque de lado.',
  'machine-45-leg-press': 'Apoie costas e quadril no encosto e coloque os pés na plataforma. Desça na amplitude liberada, mantendo os joelhos na direção dos pés. Empurre sem travar os joelhos.',
  'C3': 'Na cadeira flexora, alinhe os joelhos com o eixo e ajuste o rolo junto à parte de trás dos tornozelos. Dobre os joelhos na amplitude liberada e retorne devagar.',
  'machine-hip-thrust': 'Apoie as costas e posicione a almofada sobre o quadril conforme a máquina. Com os pés firmes, eleve o quadril e retorne sem arquear a lombar.',
  'C5': 'Sente-se com as almofadas sobre as coxas e a parte da frente dos pés na plataforma. Eleve os calcanhares e abaixe com controle.',
  'machine-back-extension': 'Ajuste o assento e o apoio das costas conforme a máquina. Estenda o tronco até uma posição neutra e retorne devagar.',
};
