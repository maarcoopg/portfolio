// Contenido de cada proyecto. Solo proyectos públicos.
import { pulso, vigia, trading, borroo, datahub, graph } from './shapes.js?v=20261212';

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
    id: 'borroo', gen: borroo, accent: '#b58bff',
    kind: 'Backend · Plataforma web', year: 'Equipo',
    title: 'Borroo',
    tagline: 'Plataforma de alquiler de objetos entre particulares y pequeñas empresas.',
    body: [
      'Proyecto en equipo de la asignatura ISPP: los usuarios encuentran productos cercanos para alquilar o ponen en alquiler los suyos.',
      'API REST en Django con autenticación JWT (SimpleJWT), gestión de artículos con imágenes y base de datos MariaDB; frontend en React + Vite y tests con Pytest.',
    ],
    metrics: [['JWT', 'autenticación con SimpleJWT'], ['REST', 'API en Django REST Framework'], ['Equipo', 'desarrollo con flujo profesional en GitHub']],
    stack: ['Django REST', 'JWT', 'MariaDB', 'React', 'Pytest'],
    links: [['Código', 'https://github.com/ISPP-2425-G4/borroo']],
  },
  {
    id: 'poke-hub', gen: datahub, accent: '#ffcf4a',
    kind: 'Backend · Ciencia abierta', year: 'Equipo',
    title: 'poke-hub',
    tagline: 'Adaptación de UVLHub: repositorio de datasets integrado con Zenodo y flamapy.',
    body: [
      'Repositorio de modelos de datos siguiendo principios de ciencia abierta, adaptado a partir de UVLHub (DiversoLab) en Flask.',
      'Borradores privados de datasets, modelos de datos y migraciones con Alembic, desarrollado en equipo con integración continua y un flujo de trabajo estricto en GitHub.',
    ],
    metrics: [['Flask', 'aplicación modular'], ['Alembic', 'migraciones de base de datos'], ['CI', 'tests automáticos con Pytest']],
    stack: ['Python', 'Flask', 'MariaDB', 'Alembic', 'GitHub Actions'],
    links: [['Código', 'https://github.com/poke-hub/poke-hub']],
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
