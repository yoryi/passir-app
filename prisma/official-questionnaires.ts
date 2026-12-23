import type { BeneficiaryCategory, Classification, PrismaClient } from "@prisma/client";

type Option = { label: string; value: string; score: number; order: number };
type OfficialQuestion = {
  dimension: string;
  text: string;
  helpText?: string;
  isRedFlag?: boolean;
  options: Option[];
};
type OfficialQuestionnaire = {
  category: BeneficiaryCategory;
  name: string;
  dimensions: { name: string; description: string }[];
  questions: OfficialQuestion[];
};

const SCALAR: Option[] = [
  { label: "Nunca / No (0)", value: "0", score: 0, order: 1 },
  { label: "Algunas veces / Leve (1)", value: "1", score: 1, order: 2 },
  { label: "Casi siempre / Frecuente (2)", value: "2", score: 2, order: 3 },
];

const RED_FLAG: Option[] = [
  { label: "No", value: "0", score: 0, order: 1 },
  { label: "Sí", value: "1", score: 0, order: 2 },
];

function scalar(dimension: string, helpText: string, text: string): OfficialQuestion {
  return { dimension, helpText, text, options: SCALAR };
}

function redFlag(dimension: string, helpText: string, text: string): OfficialQuestion {
  return { dimension, helpText, text, isRedFlag: true, options: RED_FLAG };
}

const NINO: OfficialQuestionnaire = {
  category: "NINO",
  name: "Cuestionario triangulado — Población infantil",
  dimensions: [
    {
      name: "Ámbito familiar",
      description: "12 preguntas dirigidas a padres o acudientes. Ítems 1 al 12.",
    },
    {
      name: "Ámbito escolar",
      description: "12 preguntas dirigidas a docentes o director de grupo. Ítems 13 al 24.",
    },
    {
      name: "Aplicación directa",
      description: "12 preguntas para niños y niñas. Ítems 25 al 36.",
    },
  ],
  questions: [
    scalar("Ámbito familiar", "Sueño y somatización (RQC) · Padres / acudientes", "¿El niño(a) tiene dificultad para dormir, pesadillas frecuentes o se queja de dolores de cabeza/estómago sin causa médica?"),
    scalar("Ámbito familiar", "Regulación emocional · Padres / acudientes", "¿Presenta pataletas muy intensas, llanto fácil o cambios bruscos de ánimo difíciles de calmar en casa?"),
    scalar("Ámbito familiar", "Miedos y ansiedad · Padres / acudientes", "¿Muestra miedos excesivos (a quedarse solo, a la oscuridad o a separarse de sus padres) que afectan su rutina diaria?"),
    scalar("Ámbito familiar", "Conducta y normas · Padres / acudientes", "¿Desobedece constantemente las normas básicas en el hogar o reacciona con agresividad hacia familiares?"),
    scalar("Ámbito familiar", "Alimentación y control · Padres / acudientes", "¿Ha tenido cambios bruscos en el apetito o pérdida del control de esfínteres (se orina en la cama) teniendo edad para controlarlo?"),
    scalar("Ámbito familiar", "Autonomía y cuidado · Padres / acudientes", "¿Pasa muchas horas solo sin supervisión de un adulto responsable o realiza labores pesadas en casa/campo?"),
    scalar("Ámbito familiar", "Pantallas y rutinas · Padres / acudientes", "¿Pasa tiempo excesivo frente a celulares/pantallas sin control, alterando su descanso o conducta familiar?"),
    scalar("Ámbito familiar", "Clima y duelos familiares · Padres / acudientes", "¿Ha vivido recientemente pérdidas importantes (fallecimiento, separación de padres) o presenciado discusiones graves en casa?"),
    scalar("Ámbito familiar", "Comunicación familiar · Padres / acudientes", "¿Le cuesta contar en casa lo que siente o carece de un adulto de confianza que lo escuche diariamente?"),
    scalar("Ámbito familiar", "Pautas de crianza · Padres / acudientes", "¿Recibe en casa gritos frecuentes, humillaciones o castigos físicos como forma habitual de corrección?"),
    redFlag("Ámbito familiar", "Bandera roja familiar · Padres / acudientes", "¿Ha sufrido golpes con marcas, quemaduras, abandono grave o negligencia en alimentación/salud en el hogar?"),
    redFlag("Ámbito familiar", "Bandera roja familiar · Padres / acudientes", "¿Existen sospechas o señales de tocamientos indebidos, abuso sexual o violencia física grave en su entorno?"),
    scalar("Ámbito escolar", "Atención y concentración · Docentes / director de grupo", "¿Le cuesta mantener la atención en clase, se distrae con facilidad o parece no escuchar cuando se le dan instrucciones?"),
    scalar("Ámbito escolar", "Actividad motora · Docentes / director de grupo", "¿Es excesivamente inquieto(a), se levanta constantemente del puesto o actúa impulsivamente sin medir peligro?"),
    scalar("Ámbito escolar", "Rendimiento académico · Docentes / director de grupo", "¿Ha presentado una baja repentina en su rendimiento escolar o desinterés marcado por las tareas?"),
    scalar("Ámbito escolar", "Asistencia escolar · Docentes / director de grupo", "¿Falta con frecuencia al colegio sin justificación médica o muestra rechazo/llanto al ingresar a la institución?"),
    scalar("Ámbito escolar", "Lenguaje y expresión · Docentes / director de grupo", "¿Presenta dificultades notorias en el lenguaje o para expresar sus ideas comparado con sus compañeros de edad?"),
    scalar("Ámbito escolar", "Relación con pares · Docentes / director de grupo", "¿Se aísla en los descansos, tiene dificultad para hacer amigos o es rechazado por el grupo?"),
    scalar("Ámbito escolar", "Convivencia y agresión · Docentes / director de grupo", "¿Pelea con frecuencia, empuja, golpea o responde con ira desproporcionada ante frustraciones en el aula?"),
    scalar("Ámbito escolar", "Acoso escolar (bullying) · Docentes / director de grupo", "¿Observa que es víctima de burlas constantes, apodos, exclusión o intimidación por parte de otros estudiantes?"),
    scalar("Ámbito escolar", "Estado físico en aula · Docentes / director de grupo", "¿Llega al colegio excesivamente cansado, con sueño, desaseado o con señales de no haber desayunado?"),
    scalar("Ámbito escolar", "Acompañamiento familiar · Docentes / director de grupo", "¿Se evidencia falta de seguimiento de sus acudientes (no asisten a citaciones ni revisan cuadernos/actividades)?"),
    redFlag("Ámbito escolar", "Bandera roja escolar · Docentes / director de grupo", "¿El estudiante ha manifestado en el colegio ideas de hacerse daño, lastimarse o deseos de no vivir?"),
    redFlag("Ámbito escolar", "Bandera roja escolar · Docentes / director de grupo", "¿Se han observado en el plantel señales de consumo de sustancias/inhalantes o marcas físicas de maltrato reciente?"),
    scalar("Aplicación directa", "Estado de ánimo · Niños y niñas", "¿Te sientes triste o con ganas de llorar muchas veces durante la semana?"),
    scalar("Aplicación directa", "Preocupación / miedo · Niños y niñas", "¿Sientes mucho miedo o nervios en tu barriga cuando vas al colegio o cuando estás en casa?"),
    scalar("Aplicación directa", "Enojo / ira · Niños y niñas", "¿Te pones muy bravo(a) con facilidad y sientes ganas de gritar o tirar cosas?"),
    scalar("Aplicación directa", "Juego y disfrute · Niños y niñas", "¿Has dejado de disfrutar los juegos o actividades que antes te gustaban mucho?"),
    scalar("Aplicación directa", "Autoestima · Niños y niñas", "¿A veces piensas que haces todo mal o que eres menos capaz que los demás niños?"),
    scalar("Aplicación directa", "Descanso nocturno · Niños y niñas", "¿Te cuesta trabajo dormirte en la noche o te despiertas asustado(a) por sueños feos?"),
    scalar("Aplicación directa", "Amistades · Niños y niñas", "¿Te sientes solo(a) en el recreo porque sientes que no tienes amigos con quien jugar?"),
    scalar("Aplicación directa", "Trato entre pares · Niños y niñas", "¿Algún compañero(a) te molesta, te dice cosas feas o te pega en el colegio o en el camino?"),
    scalar("Aplicación directa", "Escucha en casa · Niños y niñas", "¿Sientes que en tu casa nadie tiene tiempo para escucharte o jugar contigo?"),
    scalar("Aplicación directa", "Seguridad rural/urbana · Niños y niñas", "¿Te sientes asustado(a) o inseguro(a) en tu barrio/vereda o en el camino hacia la escuela?"),
    redFlag("Aplicación directa", "Bandera roja directa · Niños y niñas", "¿Alguien en tu casa o fuera de ella te golpea fuerte o te toca partes de tu cuerpo que te hacen sentir mal?"),
    redFlag("Aplicación directa", "Bandera roja directa · Niños y niñas", "¿Alguna vez has pensado en hacerte daño a ti mismo(a) o has deseado desaparecer?"),
  ],
};

const MADRE: OfficialQuestionnaire = {
  category: "MADRE_CABEZA",
  name: "Cuestionario — Mujeres cabeza de familia",
  dimensions: [
    { name: "Salud emocional", description: "Dimensión A. Homologado SRQ. Ítems 1 al 8." },
    { name: "Sobrecarga del cuidado", description: "Dimensión B. Escala Zarit. Ítems 9 al 16." },
    { name: "Vulnerabilidad socioeconómica", description: "Dimensión C. Rural/urbana. Ítems 17 al 24." },
    { name: "Clima familiar y relaciones", description: "Dimensión D. Ítems 25 al 30." },
    { name: "Banderas rojas", description: "Dimensión E. Riesgo crítico. Ítems 31 al 36." },
  ],
  questions: [
    scalar("Salud emocional", "Dimensión A · Salud emocional (SRQ)", "¿Se ha sentido triste, desanimada o con ganas de llorar la mayor parte del día en las últimas semanas?"),
    scalar("Salud emocional", "Dimensión A · Salud emocional", "¿Se siente constantemente nerviosa, tensa, angustiada o con sensación de que algo malo va a pasar?"),
    scalar("Salud emocional", "Dimensión A · Salud emocional", "¿Tiene dificultad para dormir (insomnio) o se despierta sintiendo que no descansó nada?"),
    scalar("Salud emocional", "Dimensión A · Salud emocional", "¿Siente cansancio físico y mental permanente incluso sin haber realizado esfuerzo excesivo?"),
    scalar("Salud emocional", "Dimensión A · Salud emocional", "¿Le cuesta concentrarse, tomar decisiones cotidianas o se le olvidan las cosas con facilidad?"),
    scalar("Salud emocional", "Dimensión A · Salud emocional", "¿Sufre dolores frecuentes de cabeza, tensión en el cuello/espalda o molestias estomacales por estrés?"),
    scalar("Salud emocional", "Dimensión A · Salud emocional", "¿Se siente irritable, impaciente o explota con facilidad ante situaciones pequeñas?"),
    scalar("Salud emocional", "Dimensión A · Salud emocional", "¿Ha perdido el interés o el disfrute por actividades sociales, personales o de autocuidado?"),
    scalar("Sobrecarga del cuidado", "Dimensión B · Sobrecarga del cuidado (Zarit)", "¿Siente que toda la responsabilidad económica y de crianza de sus hijos recae exclusivamente sobre usted?"),
    scalar("Sobrecarga del cuidado", "Dimensión B · Sobrecarga del cuidado", "¿Siente que no tiene tiempo ni espacio para usted misma debido a las tareas del hogar y el cuidado?"),
    scalar("Sobrecarga del cuidado", "Dimensión B · Sobrecarga del cuidado", "¿Se siente culpable o frustrada pensando que debería hacer más por sus hijos pero no le alcanzan las fuerzas?"),
    scalar("Sobrecarga del cuidado", "Dimensión B · Sobrecarga del cuidado", "¿Tiene dificultades para manejar la disciplina, rebeldía o rendimiento escolar de sus hijos?"),
    scalar("Sobrecarga del cuidado", "Dimensión B · Sobrecarga del cuidado", "¿Además de sus hijos, tiene a su cargo el cuidado de un adulto mayor o familiar enfermo/con discapacidad?"),
    scalar("Sobrecarga del cuidado", "Dimensión B · Sobrecarga del cuidado", "¿Siente que su salud física se ha deteriorado por postergar sus propias citas médicas o descanso?"),
    scalar("Sobrecarga del cuidado", "Dimensión B · Sobrecarga del cuidado", "¿Se siente emocionalmente agotada ('quemada') al terminar la jornada diaria?"),
    scalar("Sobrecarga del cuidado", "Dimensión B · Sobrecarga del cuidado", "¿Siente miedo o incertidumbre constante sobre el futuro de sus hijos si a usted le llegara a pasar algo?"),
    scalar("Vulnerabilidad socioeconómica", "Dimensión C · Vulnerabilidad socioeconómica rural/urbana", "¿La inestabilidad laboral o falta de ingresos diarios le genera angustia intensa para cubrir alimentación o servicios?"),
    scalar("Vulnerabilidad socioeconómica", "Dimensión C · Vulnerabilidad socioeconómica rural/urbana", "¿Carece de una persona de confianza en el barrio/vereda que le ayude a cuidar a sus hijos en una emergencia?"),
    scalar("Vulnerabilidad socioeconómica", "Dimensión C · Vulnerabilidad socioeconómica rural/urbana", "¿Se siente sola, aislada o sin apoyo emocional de familiares o vecinos?"),
    scalar("Vulnerabilidad socioeconómica", "Dimensión C · Vulnerabilidad socioeconómica rural/urbana", "¿Ha vivido recientemente una separación conflictiva, abandono de pareja o duelo familiar sin apoyo?"),
    scalar("Vulnerabilidad socioeconómica", "Dimensión C · Vulnerabilidad socioeconómica rural/urbana", "¿Siente que su opinión o sus derechos no son respetados en su entorno familiar o comunitario?"),
    scalar("Vulnerabilidad socioeconómica", "Dimensión C · Vulnerabilidad socioeconómica rural/urbana", "¿Tiene dificultades de transporte o acceso a servicios institucionales desde su vereda/barrio?"),
    scalar("Vulnerabilidad socioeconómica", "Dimensión C · Vulnerabilidad socioeconómica rural/urbana", "¿Ha dejado de buscar oportunidades de estudio o empleo por no tener quién apoye el cuidado de sus hijos?"),
    scalar("Vulnerabilidad socioeconómica", "Dimensión C · Vulnerabilidad socioeconómica rural/urbana", "¿Siente vergüenza o temor de pedir ayuda psicológica por miedo a ser juzgada como 'mala madre'?"),
    scalar("Clima familiar y relaciones", "Dimensión D · Clima familiar y relaciones", "¿Existen discusiones frecuentes, gritos o tensiones graves en su hogar?"),
    scalar("Clima familiar y relaciones", "Dimensión D · Clima familiar y relaciones", "¿Su expareja o algún familiar incumple con el apoyo económico o emocional hacia sus hijos?"),
    scalar("Clima familiar y relaciones", "Dimensión D · Clima familiar y relaciones", "¿Alguien en su entorno controla su dinero, sus salidas, su celular o sus amistades?"),
    scalar("Clima familiar y relaciones", "Dimensión D · Clima familiar y relaciones", "¿Recibe insultos, humillaciones, descalificaciones o amenazas verbales en su hogar?"),
    scalar("Clima familiar y relaciones", "Dimensión D · Clima familiar y relaciones", "¿Siente temor de expresar lo que piensa frente a su pareja, expareja o algún familiar?"),
    scalar("Clima familiar y relaciones", "Dimensión D · Clima familiar y relaciones", "¿Siente que ha perdido la esperanza de que su situación personal y familiar pueda mejorar?"),
    redFlag("Banderas rojas", "Dimensión E · Bandera roja (riesgo crítico)", "¿Ha tenido pensamientos de quitarse la vida, hacerse daño o siente que 'sería mejor no despertar'?"),
    redFlag("Banderas rojas", "Dimensión E · Bandera roja (riesgo crítico)", "¿Sufre o ha sufrido recientemente agresiones físicas (golpes, empujones, encierros) por parte de pareja/expareja o familiar?"),
    redFlag("Banderas rojas", "Dimensión E · Bandera roja (riesgo crítico)", "¿Ha recibido amenazas de muerte o intimidación con armas contra usted o contra sus hijos?"),
    redFlag("Banderas rojas", "Dimensión E · Bandera roja (riesgo crítico)", "¿Ha sido forzada a tener relaciones o actos sexuales contra su voluntad?"),
    redFlag("Banderas rojas", "Dimensión E · Bandera roja (riesgo crítico)", "¿Presenta crisis de pánico o llanto incontrolable que le impide cuidar de sí misma o de sus hijos hoy?"),
    redFlag("Banderas rojas", "Dimensión E · Bandera roja (riesgo crítico)", "¿Consume alcohol, medicamentos sin fórmula o sustancias para intentar aliviar su angustia?"),
  ],
};

const ADULTO: OfficialQuestionnaire = {
  category: "ADULTO_MAYOR",
  name: "Cuestionario — Población adulto mayor",
  dimensions: [
    { name: "Estado de ánimo", description: "Dimensión A. Homologado Yesavage. Ítems 1 al 8." },
    { name: "Soledad y redes de apoyo", description: "Dimensión B. APGAR familiar. Ítems 9 al 16." },
    { name: "Memoria, sueño y funcionalidad", description: "Dimensión C. Ítems 17 al 24." },
    { name: "Trato digno y entorno familiar", description: "Dimensión D. Ítems 25 al 30." },
    { name: "Banderas rojas", description: "Dimensión E. Riesgo crítico. Ítems 31 al 36." },
  ],
  questions: [
    scalar("Estado de ánimo", "Dimensión A · Estado de ánimo (Yesavage)", "¿Siente con frecuencia tristeza, vacío interior o ganas de llorar sin una razón clara?"),
    scalar("Estado de ánimo", "Dimensión A · Estado de ánimo", "¿Ha perdido el interés por actividades, paseos, reuniones o pasatiempos que antes disfrutaba?"),
    scalar("Estado de ánimo", "Dimensión A · Estado de ánimo", "¿Siente que su vida está vacía o que ya no tiene propósitos ni ilusiones para el futuro?"),
    scalar("Estado de ánimo", "Dimensión A · Estado de ánimo", "¿Se siente con frecuencia aburrido, desanimado o sin energía para iniciar el día?"),
    scalar("Estado de ánimo", "Dimensión A · Estado de ánimo", "¿Se preocupa en exceso por pequeñas cosas o siente angustia y nerviosismo constante?"),
    scalar("Estado de ánimo", "Dimensión A · Estado de ánimo", "¿Siente que es una carga o un estorbo para su familia o para quienes viven con usted?"),
    scalar("Estado de ánimo", "Dimensión A · Estado de ánimo", "¿Prefiere quedarse encerrado en casa/cuarto antes que salir y compartir con vecinos o amigos?"),
    scalar("Estado de ánimo", "Dimensión A · Estado de ánimo", "¿Le cuesta superar la pérdida de su pareja, hijos u otros seres queridos fallecidos (duelo no resuelto)?"),
    scalar("Soledad y redes de apoyo", "Dimensión B · Soledad y redes de apoyo (APGAR)", "¿Se siente solo(a) o abandonado(a) emocionalmente aunque viva acompañado(a) en la misma casa?"),
    scalar("Soledad y redes de apoyo", "Dimensión B · Soledad y redes de apoyo", "¿Siente que su familia no le escucha, no toma en cuenta su opinión o no le dedica tiempo?"),
    scalar("Soledad y redes de apoyo", "Dimensión B · Soledad y redes de apoyo", "¿Carece de familiares o vecinos cercanos que le visiten o llamen regularmente para saber cómo está?"),
    scalar("Soledad y redes de apoyo", "Dimensión B · Soledad y redes de apoyo", "¿Si se enferma o necesita ir a una cita médica, tiene dificultad para conseguir quien le acompañe?"),
    scalar("Soledad y redes de apoyo", "Dimensión B · Soledad y redes de apoyo", "¿Siente que ha perdido su rol de respeto y autoridad dentro de su hogar o comunidad?"),
    scalar("Soledad y redes de apoyo", "Dimensión B · Soledad y redes de apoyo", "¿No participa en ningún grupo comunitario, iglesia, club de adulto mayor o actividad social?"),
    scalar("Soledad y redes de apoyo", "Dimensión B · Soledad y redes de apoyo", "¿Tiene dificultades económicas o falta de pensión/subsidio que le impiden cubrir sus necesidades básicas?"),
    scalar("Soledad y redes de apoyo", "Dimensión B · Soledad y redes de apoyo", "¿Tiene a su cargo el cuidado permanente de nietos menores sintiendo agotamiento físico o emocional?"),
    scalar("Memoria, sueño y funcionalidad", "Dimensión C · Memoria, sueño y funcionalidad", "¿Nota que tiene más problemas de memoria reciente (olvida recados, dónde dejó objetos o si tomó su medicina) que otras personas de su edad?"),
    scalar("Memoria, sueño y funcionalidad", "Dimensión C · Memoria, sueño y funcionalidad", "¿Se desorienta ocasionalmente respecto a la fecha, el día de la semana o lugares conocidos del barrio/vereda?"),
    scalar("Memoria, sueño y funcionalidad", "Dimensión C · Memoria, sueño y funcionalidad", "¿Tiene dificultad para dormir bien en la noche o se despierta de madrugada con pensamientos angustiosos?"),
    scalar("Memoria, sueño y funcionalidad", "Dimensión C · Memoria, sueño y funcionalidad", "¿Ha disminuido su apetito o ha perdido peso de manera notoria en los últimos meses?"),
    scalar("Memoria, sueño y funcionalidad", "Dimensión C · Memoria, sueño y funcionalidad", "¿Sus dolores físicos o enfermedades crónicas (hipertensión, diabetes, artrosis) le generan desesperanza?"),
    scalar("Memoria, sueño y funcionalidad", "Dimensión C · Memoria, sueño y funcionalidad", "¿Tiene dificultades de movilidad, visión o audición que le aíslan de conversar con los demás?"),
    scalar("Memoria, sueño y funcionalidad", "Dimensión C · Memoria, sueño y funcionalidad", "¿Siente miedo de sufrir caídas o accidentes al desplazarse dentro de su vivienda o en la calle/trocha?"),
    scalar("Memoria, sueño y funcionalidad", "Dimensión C · Memoria, sueño y funcionalidad", "¿Tiene dificultad para reclamar sus medicamentos o asistir a controles en su centro de salud rural/urbano?"),
    scalar("Trato digno y entorno familiar", "Dimensión D · Trato digno y entorno familiar", "¿Se siente tratado(a) con impaciencia, gritos o malos modos por parte de quienes le cuidan o conviven con usted?"),
    scalar("Trato digno y entorno familiar", "Dimensión D · Trato digno y entorno familiar", "¿Alguien dispone de su dinero, pensión, subsidio o bienes sin pedirle permiso ni rendirle cuentas?"),
    scalar("Trato digno y entorno familiar", "Dimensión D · Trato digno y entorno familiar", "¿Le impiden recibir visitas, salir de casa o comunicarse libremente con otros familiares?"),
    scalar("Trato digno y entorno familiar", "Dimensión D · Trato digno y entorno familiar", "¿Siente que en su hogar minimizan sus dolencias físicas o emocionales diciendo que 'son cosas de la edad'?"),
    scalar("Trato digno y entorno familiar", "Dimensión D · Trato digno y entorno familiar", "¿Se siente inseguro(a) o desprotegido(a) en la vivienda donde reside actualmente?"),
    scalar("Trato digno y entorno familiar", "Dimensión D · Trato digno y entorno familiar", "¿Siente temor de expresar inconformidades por miedo a ser abandonado(a) o maltratado(a)?"),
    redFlag("Banderas rojas", "Dimensión E · Bandera roja (riesgo crítico)", "¿Ha pensado que sería mejor morirse, quitarse la vida o ha deseado no despertar?"),
    redFlag("Banderas rojas", "Dimensión E · Bandera roja (riesgo crítico)", "¿Sufre agresiones físicas (golpes, empujones, amarres o encierros) por parte de familiares o cuidadores?"),
    redFlag("Banderas rojas", "Dimensión E · Bandera roja (riesgo crítico)", "¿Se encuentra en situación de abandono total (sin alimento suficiente, sin techo seguro o sin medicamentos vitales)?"),
    redFlag("Banderas rojas", "Dimensión E · Bandera roja (riesgo crítico)", "¿Es víctima de despojo económico grave o amenazas para obligarle a firmar documentos/propiedades?"),
    redFlag("Banderas rojas", "Dimensión E · Bandera roja (riesgo crítico)", "¿Presenta desorientación severa, alucinaciones o extravío reciente fuera de su hogar?"),
    redFlag("Banderas rojas", "Dimensión E · Bandera roja (riesgo crítico)", "¿Presenta crisis emocional aguda o dolor psíquico insoportable que requiere atención inmediata hoy?"),
  ],
};

export const OFFICIAL_QUESTIONNAIRES: OfficialQuestionnaire[] = [NINO, MADRE, ADULTO];

export const QUESTIONNAIRE_SHELLS: { category: BeneficiaryCategory; name: string }[] = [
  { category: "NINO", name: NINO.name },
  { category: "MADRE_CABEZA", name: MADRE.name },
  { category: "ADULTO_MAYOR", name: ADULTO.name },
];

const OVERALL_RULES: { minScore: number; maxScore: number; classification: Classification }[] = [
  { minScore: 0, maxScore: 18, classification: "EN_MEJORIA" },
  { minScore: 19, maxScore: 36, classification: "EN_PROCESO" },
  { minScore: 37, maxScore: 60, classification: "EN_RIESGO" },
];

function rulesForMax(maxScore: number) {
  const max = Math.max(maxScore, 0);
  const third = Math.max(1, Math.round(max / 3) || 1);
  return [
    { minScore: 0, maxScore: Math.min(third, max), classification: "EN_MEJORIA" as Classification },
    { minScore: Math.min(third + 1, max), maxScore: Math.min(third * 2, max), classification: "EN_PROCESO" as Classification },
    { minScore: Math.min(third * 2 + 1, max), maxScore: max, classification: "EN_RIESGO" as Classification },
  ];
}

function sameOfficialQuestions(
  published: { text: string; isRedFlag: boolean; helpText: string | null; options: { label: string; score: number }[] }[],
  official: OfficialQuestion[],
) {
  if (published.length !== official.length) return false;
  return official.every((item, index) => {
    const current = published[index];
    return (
      current?.text === item.text &&
      Boolean(current?.isRedFlag) === Boolean(item.isRedFlag) &&
      (current?.helpText || "") === (item.helpText || "") &&
      current?.options.some((option) => option.label === item.options[0]?.label) &&
      current?.options.some((option) => option.score === Math.max(...item.options.map((option) => option.score)))
    );
  });
}

async function publishOfficial(prisma: PrismaClient, questionnaireId: string, official: OfficialQuestionnaire) {
  const published = await prisma.questionnaireVersion.findFirst({
    where: { questionnaireId, status: "PUBLISHED" },
    include: { questions: { orderBy: { order: "asc" }, include: { options: { orderBy: { order: "asc" } } } } },
  });
  if (published && sameOfficialQuestions(published.questions, official.questions)) return;

  const last = await prisma.questionnaireVersion.findFirst({
    where: { questionnaireId },
    orderBy: { version: "desc" },
  });

  await prisma.questionnaireVersion.updateMany({
    where: { questionnaireId, status: "PUBLISHED" },
    data: { status: "ARCHIVED" },
  });

  const version = await prisma.questionnaireVersion.create({
    data: {
      questionnaireId,
      version: (last?.version || 0) + 1,
      status: "PUBLISHED",
      publishedAt: new Date(),
    },
  });

  const dimensionIds = new Map<string, string>();
  const dimensionMax = new Map<string, number>();
  for (const [index, dimension] of official.dimensions.entries()) {
    const created = await prisma.dimension.create({
      data: {
        questionnaireVersionId: version.id,
        name: dimension.name,
        order: index + 1,
        description: dimension.description,
      },
    });
    dimensionIds.set(dimension.name, created.id);
    dimensionMax.set(created.id, 0);
  }

  const prefix = official.category.slice(0, 3);
  for (const [index, item] of official.questions.entries()) {
    const dimensionId = dimensionIds.get(item.dimension)!;
    const question = await prisma.question.create({
      data: {
        questionnaireVersionId: version.id,
        dimensionId,
        code: `${prefix}-${String(index + 1).padStart(2, "0")}`,
        text: item.text,
        type: "SINGLE",
        required: true,
        order: index + 1,
        isRedFlag: Boolean(item.isRedFlag),
        helpText: item.helpText,
        options: { create: item.options },
      },
      include: { options: true, dimension: true },
    });

    if (!item.isRedFlag) {
      const questionMax = Math.max(...item.options.map((option) => option.score), 0);
      dimensionMax.set(dimensionId, (dimensionMax.get(dimensionId) || 0) + questionMax);
    }

    await prisma.questionnaireVersionQuestion.create({
      data: {
        questionnaireVersionId: version.id,
        questionId: question.id,
        order: question.order,
        snapshot: {
          id: question.id,
          code: question.code,
          text: question.text,
          type: question.type,
          required: question.required,
          order: question.order,
          isRedFlag: question.isRedFlag,
          helpText: question.helpText,
          dimension: question.dimension.name,
          options: question.options,
        },
      },
    });
  }

  const dimensionRules = [...dimensionMax.entries()].flatMap(([dimensionId, maxScore]) =>
    rulesForMax(maxScore).map((rule) => ({
      questionnaireVersionId: version.id,
      dimensionId,
      ...rule,
    })),
  );
  await prisma.classificationRule.createMany({
    data: [
      ...dimensionRules,
      ...OVERALL_RULES.map((rule) => ({
        questionnaireVersionId: version.id,
        ...rule,
      })),
    ],
  });
}

export async function ensureOfficialQuestionnaires(prisma: PrismaClient) {
  for (const shell of QUESTIONNAIRE_SHELLS) {
    const existing = await prisma.questionnaire.findFirst({ where: { category: shell.category } });
    const questionnaire = existing
      ? await prisma.questionnaire.update({
          where: { id: existing.id },
          data: { name: shell.name },
        })
      : await prisma.questionnaire.create({
          data: {
            name: shell.name,
            category: shell.category,
            evaluationType: "TAMIZAJE",
            roles: { create: [{ role: "DIGITADOR" }, { role: "PSICOLOGO" }, { role: "ADMIN" }] },
          },
        });

    const official = OFFICIAL_QUESTIONNAIRES.find((item) => item.category === shell.category);
    if (official) await publishOfficial(prisma, questionnaire.id, official);
  }
}
