// Contenido de cada proyecto (textos en español; el inglés, en i18n/projects.en.js). Solo proyectos públicos.
import { pulso, vigia, marea, trading, calle, graph } from './shapes.js?v=20261217a';
import { PROJECTS_EN } from './i18n/projects.en.js?v=20261217a';

export const PROJECTS = [
  {
    id: 'pulso-pvpc', gen: pulso, accent: '#ffb547',
    kind: 'Datos · Series temporales', year: '2026',
    title: 'Pulso PVPC',
    tagline: 'Pronóstico del precio horario de la electricidad en España a 2–7 días vista.',
    body: [
      'Modelo LightGBM directo (uno por horizonte) que predice el precio del mercado diario de OMIE de D+2 a D+7, con previsiones meteorológicas tal y como estaban disponibles en cada momento.',
      'Se evalúa con un backtest walk-forward de un año completo que solo usa los datos publicados en la fecha de cada pronóstico: sin fugas de información del futuro.',
    ],
    metrics: [['−17,6 %', 'error (MAE) frente a la referencia de persistencia'], ['52.560', 'predicciones evaluadas en 365 días'], ['P10–P90', 'intervalos de predicción calibrados']],
    stack: ['Python', 'pandas', 'LightGBM', 'scikit-learn', 'React'],
    links: [['Ver la web', 'https://pulso-pvpc.netlify.app'], ['Código', 'https://github.com/maarcoopg/pulso-pvpc']],
  },
  {
    id: 'vigia', gen: vigia, accent: '#ff7a45',
    kind: 'Machine Learning · Industria 4.0', year: '2026',
    title: 'Vigía',
    tagline: 'Mantenimiento predictivo de motores de avión: cuánta vida les queda, con qué riesgo y cuánto se ahorra.',
    body: [
      'Sobre los motores turbofán simulados por la NASA (C-MAPSS), una red neuronal temporal de supervivencia estima la vida restante, su intervalo y la probabilidad de fallo a 15, 30 y 50 ciclos. Un detector aparte avisa cuando los sensores se alejan de lo normal.',
      'Validación por motores completos, comparación con LightGBM y simulación de costes de mantenimiento. En el examen final con el test oficial, hecho una sola vez y con las predicciones congeladas antes, LightGBM quedó por delante de la red: se publica tal cual.',
    ],
    metrics: [['−44 %', 'gasto frente a volar hasta el fallo (simulación, costes ilustrativos)'], ['12,4', 'ciclos de error (RMSE) en el test oficial FD001, con LightGBM'], ['1', 'examen en el test oficial, con predicciones congeladas antes']],
    stack: ['Python', 'PyTorch', 'LightGBM', 'ONNX', 'React', 'three.js'],
    links: [['Ver la web', 'https://vigia-motores.netlify.app'], ['Código', 'https://github.com/maarcoopg/vigia-predictive-maintenance']],
  },
  {
    id: 'marea', gen: marea, size: 4.2, accent: '#36d6c3',
    kind: 'Optimización · Energía', year: '2026',
    title: 'Marea',
    tagline: 'Gestor de energía (EMS) para la batería de una nave industrial: decide cada día cuándo cargar, cuándo enfriar y cuándo cargar las furgonetas.',
    body: [
      'Nave hipotética y simulada en Zaragoza con placas solares, una batería de 215 kWh, una cámara de frío y tres furgonetas eléctricas. Cada tarde, con previsiones de sol y consumo, un modelo de optimización (MILP) planifica el día siguiente cuarto de hora a cuarto de hora para pagar menos luz.',
      'Se evalúa en euros frente a la mejor regla simple, con un protocolo para no hacerse trampas: el modelo se diseñó con 2024 y 2025 (8,45 € al día de ahorro) y se examinó una sola vez con 2026. Desde enero de 2027 habrá planes sellados cada día con un sello de tiempo independiente antes de conocer el resultado.',
    ],
    metrics: [['14,10 €', 'ahorro medio al día frente a la mejor regla simple en el examen de 2026 (cliente simulado)'], ['−40 %', 'coste de energía frente a esa regla en 343 días'], ['1', 'solo intento de examen, con el modelo congelado antes']],
    stack: ['Python', 'Pyomo', 'HiGHS', 'LightGBM', 'GitHub Actions', 'React', 'three.js'],
    links: [['Ver la web', 'https://marea-ems.netlify.app'], ['Código', 'https://github.com/maarcoopg/marea']],
  },
  {
    id: 'tfg-finbert', gen: trading, accent: '#3dff9a',
    kind: 'Machine Learning · NLP', year: 'TFG',
    title: 'Sentimiento financiero',
    tagline: '¿Aporta el sentimiento de las noticias información a los precios para predecir la siguiente sesión?',
    body: [
      'Trabajo de Fin de Grado: modelo híbrido que combina análisis técnico con el sentimiento de noticias financieras para predecir la dirección del cierre en Apple, Microsoft, NVIDIA y Tesla.',
      'Compara un enfoque solo financiero con variantes híbridas (sentimiento de Alpha Vantage, persistencia temporal y FinBERT calculado en local) sobre cinco algoritmos, con validación temporal y resultados trazables, incluidos los negativos.',
    ],
    metrics: [['4', 'empresas: AAPL, MSFT, NVDA, TSLA'], ['5', 'algoritmos comparados, de regresión logística a LightGBM'], ['FinBERT', 'sentimiento calculado localmente']],
    stack: ['Python', 'FinBERT', 'scikit-learn', 'XGBoost', 'LightGBM'],
    links: [['Código', 'https://github.com/maarcoopg/tfg-ml-financial-sentiment']],
  },
  {
    id: 'collacion', gen: calle, accent: '#ffc24a',
    kind: 'Ingeniería de datos', year: '2026',
    title: 'Collación',
    tagline: 'Tubería diaria que reconstruye la historia de las viviendas turísticas de Sevilla, barrio a barrio.',
    body: [
      'El registro oficial de la Junta de Andalucía solo enseña lo que hay hoy. Cada día se descarga entero, se comprueba y se archiva sin tocarlo; lo que llega incompleto se aparta. Comparando las copias, dbt y DuckDB reconstruyen altas, cambios y bajas.',
      'Solo se publican totales mensuales. Los valores pequeños se ocultan y, antes de publicar, el sistema intenta deducirlos por su cuenta: si lo consigue, no publica nada.',
    ],
    metrics: [['179.273', 'registros en la primera captura'], ['99,2 %', 'de las viviendas turísticas de la capital, con barrio asignado'], ['98', 'controles de calidad sobre los datos en cada ejecución']],
    stack: ['Python', 'SQL', 'dbt', 'DuckDB', 'Parquet', 'Docker', 'GitHub Actions', 'TypeScript'],
    links: [['Ver la web', 'https://collacion.netlify.app'], ['Código', 'https://github.com/maarcoopg/collacion']],
  },
  {
    id: 'twitch-grafos', gen: graph, accent: '#c08bff',
    kind: 'ML relacional · Grafos', year: 'Grafos',
    title: 'Twitch relacional',
    tagline: 'Clasificación de nodos en la red social de Twitch combinando estructura del grafo y atributos.',
    body: [
      'Predicción de la variable «mature» de cada usuario del dataset Twitch Social Networks (ES) a partir de variables extraídas del grafo y atributos no relacionales.',
      'Comparativa de árboles de decisión, random forest y k-NN con validación cruzada, usando F1 como métrica principal porque la clase positiva es minoritaria.',
    ],
    metrics: [['F1', 'métrica principal por desbalance de clases'], ['3', 'familias de modelos comparadas'], ['0,50', 'F1 del mejor modelo (árbol, profundidad 3)']],
    stack: ['Python', 'scikit-learn', 'pandas', 'Jupyter'],
    links: [['Código', 'https://github.com/maarcoopg/trabajo-twitch-relacional']],
  },
];

export const projectsFor = (lang) => (lang === 'en' ? PROJECTS.map((p) => ({ ...p, ...PROJECTS_EN[p.id] })) : PROJECTS);
