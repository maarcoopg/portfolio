// Textos en inglés de cada proyecto, por id. El español, las figuras y el stack están en ../projects.js.
// Si se añade o cambia un proyecto allí, hay que actualizarlo aquí (lo vigila tests/i18n.test.mjs).
export const PROJECTS_EN = {
  'pulso-pvpc': {
    kind: 'Data · Time series', year: '2026',
    title: 'Pulso PVPC',
    tagline: 'Forecasting hourly electricity prices in Spain 2–7 days ahead.',
    body: [
      'A direct LightGBM model (one per horizon) that predicts the OMIE day-ahead market price from D+2 to D+7, using weather forecasts exactly as they were available at each point in time.',
      'It is evaluated with a full-year walk-forward backtest that only uses data already published on the date of each forecast: no leakage of future information.',
    ],
    metrics: [['−17.6%', 'error (MAE) against the persistence baseline'], ['52,560', 'predictions evaluated over 365 days'], ['P10–P90', 'calibrated prediction intervals']],
    links: [['Visit website', 'https://pulso-pvpc.netlify.app/en'], ['Code', 'https://github.com/maarcoopg/pulso-pvpc']],
  },
  vigia: {
    kind: 'Machine Learning · Industry 4.0', year: '2026',
    title: 'Vigía',
    tagline: 'Predictive maintenance for aircraft engines: how much life they have left, at what risk, and how much it saves.',
    body: [
      'Using the turbofan engines simulated by NASA (C-MAPSS), a temporal neural network for survival analysis estimates remaining life, its interval and the probability of failure within 15, 30 and 50 cycles. A separate detector raises an alert when the sensors drift away from normal.',
      'Validation on whole engines, a comparison with LightGBM and a simulation of maintenance costs. In the final evaluation on the official test set, run only once and with the predictions frozen beforehand, LightGBM came out ahead of the network: the result is published as it stands.',
    ],
    metrics: [['−44%', 'spend compared with flying until failure (simulation, illustrative costs)'], ['12.4', 'cycles of error (RMSE) on the official FD001 test set, with LightGBM'], ['1', 'evaluation on the official test set, with predictions frozen beforehand']],
    links: [['Visit website', 'https://vigia-motores.netlify.app/en'], ['Code', 'https://github.com/maarcoopg/vigia-predictive-maintenance']],
  },
  marea: {
    kind: 'Optimisation · Energy', year: '2026',
    title: 'Marea',
    tagline: 'An energy management system (EMS) for the battery of an industrial warehouse: each day it decides when to charge it, when to run the cooling and when to charge the vans.',
    body: [
      'A hypothetical, simulated warehouse in Zaragoza with solar panels, a 215 kWh battery, a cold room and three electric vans. Every afternoon, using solar and consumption forecasts, an optimisation model (MILP) plans the following day in quarter-hour steps to lower the electricity bill.',
      'It is evaluated in euros against the best simple rule, under a protocol designed to prevent self-deception: the model was designed on 2024 and 2025 (€8.45 saved per day) and tested only once, on 2026. From January 2027 there will be plans sealed every day with an independent timestamp before the outcome is known.',
    ],
    metrics: [['€14.10', 'average daily saving against the best simple rule in the 2026 final test (simulated customer)'], ['−40%', 'energy cost against that rule over 343 days'], ['1', 'single attempt at the final test, with the model frozen beforehand']],
    links: [['Visit website', 'https://marea-ems.netlify.app/en'], ['Code', 'https://github.com/maarcoopg/marea']],
  },
  'tfg-finbert': {
    kind: 'Machine Learning · NLP', year: 'Final-year project',
    title: 'Financial sentiment',
    tagline: 'Does news sentiment add information to prices when predicting the next trading session?',
    body: [
      'Final-year degree project: a hybrid model that combines technical analysis with financial news sentiment to predict the direction of the closing price for Apple, Microsoft, NVIDIA and Tesla.',
      'It compares a finance-only approach with hybrid variants (Alpha Vantage sentiment, temporal persistence and FinBERT run locally) across five algorithms, with temporal validation and traceable results, including the negative ones.',
    ],
    metrics: [['4', 'companies: AAPL, MSFT, NVDA, TSLA'], ['5', 'algorithms compared, from logistic regression to LightGBM'], ['FinBERT', 'sentiment computed locally']],
    links: [['Code', 'https://github.com/maarcoopg/tfg-ml-financial-sentiment']],
  },
  collacion: {
    kind: 'Data engineering', year: '2026',
    title: 'Collación',
    tagline: 'A daily pipeline that reconstructs the history of holiday lets in Seville, neighbourhood by neighbourhood.',
    body: [
      'The official register of the Junta de Andalucía (the regional government) only shows what is there today. Every day it is downloaded in full, checked and archived untouched; anything that arrives incomplete is set aside. By comparing the copies, dbt and DuckDB reconstruct new registrations, changes and removals.',
      'Only monthly totals are published. Small values are hidden and, before publishing, the system tries to deduce them on its own: if it succeeds, it publishes nothing.',
    ],
    metrics: [['179,273', 'records in the first capture'], ['99.2%', 'of holiday lets in the city of Seville assigned to a neighbourhood'], ['98', 'data quality checks on every run']],
    links: [['Visit website', 'https://collacion.netlify.app/en'], ['Code', 'https://github.com/maarcoopg/collacion']],
  },
  'twitch-grafos': {
    kind: 'Relational ML · Graphs', year: 'Graphs',
    title: 'Relational Twitch',
    tagline: 'Node classification on the Twitch social network, combining graph structure and attributes.',
    body: [
      'Prediction of the “mature” variable for each user in the Twitch Social Networks (ES) dataset, from features extracted from the graph and non-relational attributes.',
      'A comparison of decision trees, random forest and k-NN with cross-validation, using F1 as the main metric because the positive class is the minority.',
    ],
    metrics: [['F1', 'main metric because of class imbalance'], ['3', 'model families compared'], ['0.50', 'F1 of the best model (decision tree, depth 3)']],
    links: [['Code', 'https://github.com/maarcoopg/trabajo-twitch-relacional']],
  },
};
