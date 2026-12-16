// Idioma según la URL: /en y /en/... en inglés; el resto, en español. No hay detección por navegador.
export const langOf = (path) => (/^\/en(\/|$)/.test(path) ? 'en' : 'es');
// Identificador del proyecto en la ruta, sin el prefijo de idioma ('' = portada)
export const idOf = (path) => path.replace(/^\/en(?=\/|$)/, '').replace(/^\/+|\/+$/g, '');
// Ruta de un proyecto (o de la portada, sin id) en un idioma
export const pathFor = (lang, id = '') => (lang === 'en' ? (id ? `/en/${id}` : '/en') : `/${id}`);
