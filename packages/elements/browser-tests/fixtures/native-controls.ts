import choiceCss from '@kimen/tokens/css/native-choices?raw';
import chipCss from '@kimen/tokens/css/native-chip?raw';
import fieldCss from '@kimen/tokens/css/native-fields?raw';

export const nativeControlCss = [fieldCss, chipCss, choiceCss].join('\n');

export const nativeControlsForm = `
<form action="/results" method="get" aria-label="Búsqueda">
  <div data-ki-field>
    <label for="query">Búsqueda</label>
    <input data-ki-input id="query" name="query" type="search" value="amanecer" required aria-describedby="hint">
    <p data-ki-description id="hint">Busca por título.</p>
  </div>
  <div data-ki-field>
    <label for="notes">Notas</label>
    <textarea data-ki-textarea id="notes" name="notes" rows="2" aria-invalid="true" aria-describedby="notes-hint notes-error">Inicial</textarea>
    <p data-ki-description id="notes-hint">Añade contexto.</p>
    <p data-ki-error id="notes-error">Revisa la nota.</p>
  </div>
  <div data-ki-field>
    <label for="language">Idioma preferido para los resultados de esta búsqueda</label>
    <select data-ki-select id="language" name="language" tabindex="0">
      <option value="es" selected>Español de distintas regiones y comunidades</option>
      <option value="en">Inglés</option>
    </select>
  </div>
  <div data-ki-field>
    <label for="format">Formatos</label>
    <select data-ki-select id="format" name="format" multiple size="3" tabindex="0">
      <option value="text" selected>Texto</option>
      <option value="audio">Audio</option>
      <option value="video">Vídeo</option>
    </select>
  </div>
  <div class="filters">
    <span data-ki-chip>Catálogo</span>
    <a href="#help" data-ki-chip tabindex="0">Ayuda</a>
    <input id="tag-news" type="checkbox" name="tag" value="news" checked tabindex="0">
    <label data-ki-chip="filter" for="tag-news">Noticias</label>
    <input id="tag-local" type="checkbox" name="tag" value="local" tabindex="0">
    <label data-ki-chip="filter" for="tag-local">Cerca de mí</label>
    <input id="tag-disabled" type="checkbox" name="tag" value="hidden" checked disabled>
    <label data-ki-chip="filter" for="tag-disabled">Archivados</label>
  </div>
  <fieldset>
    <legend>Orden</legend>
    <input type="radio" name="order" value="recent" id="recent" checked tabindex="0">
    <label data-ki-chip="filter" for="recent">Recientes</label>
    <input type="radio" name="order" value="oldest" id="oldest" tabindex="0">
    <label data-ki-chip="filter" for="oldest">Antiguos</label>
  </fieldset>
  <label data-ki-choice="checkbox">
    <input type="checkbox" name="available" value="yes" id="available" tabindex="0">
    <span data-ki-indicator aria-hidden="true"></span> Solo disponibles
  </label>
  <fieldset>
    <legend>Vista</legend>
    <label data-ki-choice="radio">
      <input type="radio" name="view" value="grid" id="grid" checked tabindex="0">
      <span data-ki-indicator aria-hidden="true"></span> Cuadrícula
    </label>
    <label data-ki-choice="radio">
      <input type="radio" name="view" value="list" id="list" tabindex="0">
      <span data-ki-indicator aria-hidden="true"></span> Lista
    </label>
  </fieldset>
  <label data-ki-choice="switch">
    <input type="checkbox" role="switch" name="alerts" value="on" id="alerts" checked tabindex="0">
    <span data-ki-indicator aria-hidden="true"></span> Avisos
  </label>
  <fieldset disabled>
    <legend>Opciones restringidas</legend>
    <label data-ki-choice="checkbox">
      <input type="checkbox" name="restricted" value="yes" checked>
      <span data-ki-indicator aria-hidden="true"></span> Restringida
    </label>
  </fieldset>
  <div>
    <button type="submit" name="intent" value="search">Buscar</button>
    <button type="submit" id="export" name="intent" value="export" formaction="/export">Exportar</button>
    <button type="reset">Restablecer</button>
  </div>
</form>
<h2 id="help">Ayuda de búsqueda</h2>`;
